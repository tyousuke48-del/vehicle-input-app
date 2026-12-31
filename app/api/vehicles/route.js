import { NextResponse } from "next/server";

export async function POST(request) {
  const body = await request.json();
  const vin = String(body?.vin ?? "").trim();
  const model = String(body?.model ?? "").trim();
  const remarks = String(body?.remarks ?? "").trim();
  const fileName = body?.fileName ? String(body.fileName) : null;

  if (!vin || !model || !remarks) {
    return NextResponse.json({ error: "必須項目が不足しています。" }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    record: {
      id: crypto.randomUUID(),
      vin,
      model,
      fileName,
      remarks,
      createdAt: new Date().toISOString(),
    },
  });
}
