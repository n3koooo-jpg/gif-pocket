import express from "express";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
app.set('trust proxy', 1); // または true
const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const cobaltUrl = (process.env.COBALT_API_URL || "http://cobalt:9000/").replace(/\/?$/, "/");
const cobaltKey = process.env.COBALT_API_KEY || "";

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));
app.use("/api/", rateLimit({ windowMs: 60000, limit: 20 }));

function isXStatus(value) {
  try {
    const u = new URL(value);
    return ["x.com", "www.x.com", "twitter.com", "www.twitter.com"].includes(u.hostname.toLowerCase())
      && /^\/[^/]+\/status\/\d+/.test(u.pathname);
  } catch { return false; }
}
function safeUrl(value) {
  try { const u = new URL(value); return ["https:", "http:"].includes(u.protocol); }
  catch { return false; }
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.post("/api/extract", async (req, res) => {
  const url = String(req.body?.url || "").trim();
  if (!isXStatus(url)) return res.status(400).json({ error: "Xの投稿URL（/status/数字）を入力してください。" });

  try {
    const headers = { Accept: "application/json", "Content-Type": "application/json" };
    if (cobaltKey) headers.Authorization = `Api-Key ${cobaltKey}`;
    const upstream = await fetch(cobaltUrl, {
      method: "POST", headers,
      body: JSON.stringify({ url, convertGif: true, filenameStyle: "pretty" }),
      signal: AbortSignal.timeout(90000)
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(upstream.status).json({ error: data?.error?.code || `取得サーバー HTTP ${upstream.status}` });
    if (data.status === "error") return res.status(422).json({ error: data.error?.code || "投稿を取得できませんでした。" });

    if (data.status === "picker" && Array.isArray(data.picker)) {
      const gifs = data.picker.filter(x => x?.type === "gif" && safeUrl(x.url));
      if (!gifs.length) return res.status(404).json({ error: "GIFが見つかりませんでした。動画・画像のみ、またはX側の取得制限の可能性があります。" });
      return res.json({ items: gifs.map((x, i) => ({
        id: i + 1, url: x.url, thumb: safeUrl(x.thumb) ? x.thumb : x.url,
        filename: `gif-pocket-${i + 1}.gif`
      })) });
    }
    if (["tunnel", "redirect"].includes(data.status) && safeUrl(data.url)) {
      return res.json({ items: [{ id: 1, url: data.url, thumb: data.url, filename: data.filename || "gif-pocket-1.gif" }] });
    }
    return res.status(422).json({ error: "予期しない応答でした。時間をおいてお試しください。" });
  } catch (e) {
    console.error("[cobalt]", e?.name, e?.cause?.code || e?.code || "NO_CODE"); 
    return res.status(502).json({ error: e?.name === "TimeoutError" ? "取得がタイムアウトしました。" : "取得サーバーに接続できません。設定を確認してください。" });
  }
});
app.use(express.static(path.join(root, "public")));
app.get("*", (_req, res) => res.sendFile(path.join(root, "public", "index.html")));
app.listen(port, "0.0.0.0", () => console.log(`gif pocket on ${port}`));
