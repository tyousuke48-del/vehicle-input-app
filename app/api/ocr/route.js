import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    ok: true,
    mode: "mock",
    firstRegistration: "平成22年7月（\"22 7月）",
    vin: "BL5FP-104796",
    mileage: "29,262 KM",
    inspectionDate: "",
    modelName: "アクセラ 15C",
    notes: "出品番号 30488 / 評価点 4.5 / 室内薄汚れ・バンパー下A・外装小傷有り",
  });
}
