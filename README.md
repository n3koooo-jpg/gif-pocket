# gif pocket

X投稿内のGIFを取得する広告なしミニサイトです。フロントエンド、Node/Expressバックエンド、自分で運用するCobalt APIで構成しています。

## 必要なもの
- Docker Engine / Docker Compose
- インターネットから到達できるLinuxサーバー
- 独自ドメインとDNS設定
- 80/443番ポート

## 起動
1. `.env.example` を `.env` にコピー
2. `.env` の `DOMAIN=example.com` を自分のドメインに変更
3. DNSに `example.com` と `api.example.com` のA/AAAAレコードをサーバーIPへ設定
4. `docker compose up -d --build`
5. `https://example.com` を開く

CaddyがHTTPSを自動設定します。CobaltのAPI_URLは `https://api.<DOMAIN>/` です。

## APIキー
公開インスタンスはCobalt側にAPIキー認証やTurnstileなどの濫用対策を設定してください。Api-Key認証を有効にしたら `.env` に `COBALT_API_KEY` を設定し、再起動してください。Cobalt側の認証設定と同じキーを使います。認証なしで公開しないでください。

## 動作
- Xの公開投稿URLのみ受け付けます。
- Cobaltへ `convertGif: true` を送信し、picker応答からGIF項目を抽出します。
- iPhoneでは各GIFの保存リンクを開き、Safariの共有メニューから「画像を保存」。一括で写真アプリに入れる場合はiOS側の確認操作が必要です。
- 鍵アカウント、削除済み投稿、ログイン制限投稿は取得できない場合があります。
- Xの仕様変更やアクセス制限により取得失敗することがあります。
- 保存・再利用は投稿者の権利とXの規約を尊重してください。

CobaltはAGPL-3.0です。Cobalt本体を改変・再配布する場合は公式ライセンス条件に従ってください。
