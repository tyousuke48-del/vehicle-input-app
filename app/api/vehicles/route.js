import { NextResponse } from "next/server";

const memoryStore = [];

export async function GET() {
  return NextResponse.json({ ok: true, mode: "mock", items: memoryStore });
}

export async function POST(request) {
  const body = await request.json();
  const record = {
    id: `veh_${Date.now()}`,
    createdAt: new Date().toISOString(),
    ...body,
  };
  memoryStore.unshift(record);
  return NextResponse.json({ ok: true, mode: "mock", data: record }, { status: 201 });
}
