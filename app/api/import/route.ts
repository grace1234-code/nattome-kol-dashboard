import { NextResponse } from "next/server";
import { addImported } from "@/lib/redis";
import { allKols, toKol, todayMYT } from "@/lib/kols";
import type { Kol } from "@/lib/types";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const list: unknown = Array.isArray(body) ? body : body?.kols;
  if (!Array.isArray(list) || list.length === 0) {
    return NextResponse.json({ error: "格式不对：要贴 [ 开头、] 结尾的整段" }, { status: 400 });
  }
  if (list.length > 20) return NextResponse.json({ error: "一次最多导入 20 位" }, { status: 400 });

  const existing = new Set((await allKols()).map((k) => k.handle.toLowerCase()));
  const week = todayMYT();
  const added: Kol[] = [];
  const skipped: string[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") { skipped.push("有一笔不是正确格式"); continue; }
    const k = toKol(raw as Record<string, unknown>, week);
    if (typeof k === "string") { skipped.push(k); continue; }
    if (existing.has(k.handle.toLowerCase())) { skipped.push(`@${k.handle} 已经在名单里`); continue; }
    existing.add(k.handle.toLowerCase());
    added.push(k);
  }

  if (added.length) {
    try {
      await addImported(added);
    } catch {
      return NextResponse.json({ error: "数据库还没连接，没有保存" }, { status: 503 });
    }
  }
  return NextResponse.json({ added: added.map((k) => k.handle), skipped });
}
