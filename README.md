# 車両情報登録システム (vehicle-input-app)

GitHub + Vercel 連携で動かす Next.js (App Router) の初期スターターです。

## 起動手順
```bash
npm install
npm run dev
```

## Vercel 連携時の注意
- OCR や DB 保存を本番化する場合は、環境変数（`.env.local` / Vercel Environment Variables）を設定してください。
- 画像・PDF や VIN 番号を扱う際は、認証・アクセス制御と外部ストレージ/DB設計を併用してください。
