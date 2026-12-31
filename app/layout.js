import "./globals.css";

export const metadata = {
  title: "車両情報登録システム",
  description: "オークションや点検データの入力・OCR試行フォーム",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
