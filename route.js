import { NextResponse } from "next/server";

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "ファイルが見つかりません。" }, { status: 400 });
  }

  // 初期スターター用のダミー応答。本番では OCR API / Vision モデルへ送信してください。
  return NextResponse.json({
    ok: true,
    vin: "ZVW50-1234567",
    model: "トヨタ プリウス（OCR候補）",
    remarks: `添付「${file.name}」から抽出された下書きメモです。内容を確認してください。`,
    message: `「${file.name}」のOCR試行（ダミー）を完了しました。`,
  });
}
