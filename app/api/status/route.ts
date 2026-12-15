import { NextResponse } from "next/server";
import { STATUSES } from "@/lib/types";
import { setStatus } from "@/lib/redis";
import kols from "@/data/kols.json";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const handle = String(body?.handle ?? "");
  const status = String(body?.status ?? "");

  if (!(STATUSES as readonly string[]).includes(status)) {
    return NextResponse.json({ error: "状态不正确" }, { status: 400 });
  }
  if (!(kols as { handle: string }[]).some((k) => k.handle === handle)) {
    return NextResponse.json({ error: "找不到这个 KOL" }, { status: 404 });
  }

  try {
    await setStatus(handle, status);
  } catch {
    return NextResponse.json({ error: "数据库还没连接，状态没有保存" }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
