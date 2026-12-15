import kolsData from "@/data/kols.json";
import { getImported, getLastImport } from "@/lib/redis";
import type { Country, Kol } from "@/lib/types";

/** Today's date in Malaysia, YYYY-MM-DD. */
export function todayMYT(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
}

export function cleanHandle(h: unknown): string {
  return String(h ?? "").trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/.*$/, "");
}

/** Turn one pasted object into a Kol, or return an error message in Chinese. */
export function toKol(raw: Record<string, unknown>, week: string): Kol | string {
  const handle = cleanHandle(raw.handle);
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return `账号格式不对：${String(raw.handle ?? "")}`;
  const followers = Number(String(raw.followers ?? "").replace(/[, ]/g, ""));
  if (!Number.isFinite(followers) || followers < 10000) return `@${handle} 粉丝数低于 10K：${String(raw.followers ?? "")}`;
  const country = String(raw.country ?? "").toUpperCase();
  if (country !== "MY" && country !== "SG") return `@${handle} 地区要是 MY 或 SG`;
  const er = raw.engagement == null || raw.engagement === "" ? null : Number(String(raw.engagement).replace("%", ""));
  const text = (v: unknown, max = 400) => String(v ?? "").trim().slice(0, max);
  return {
    week,
    name: text(raw.name, 80) || handle,
    handle,
    ig_url: `https://www.instagram.com/${handle}/`,
    country: country as Country,
    followers: Math.round(followers),
    tier: followers < 50000 ? "10K–50K" : followers < 100000 ? "50K–100K" : "100K+",
    engagement: er != null && Number.isFinite(er) ? Math.round(er * 10) / 10 : null,
    niche: text(raw.niche, 60),
    groupbuy: text(raw.groupbuy),
    contact: text(raw.contact, 120) || "IG DM",
    reason: text(raw.reason),
    verified: "已核实",
  };
}

/** The KOL list: data/kols.json plus anything imported on the website. The file wins on duplicates. */
export async function allKols(): Promise<Kol[]> {
  const fromFile = kolsData as Kol[];
  const seen = new Set(fromFile.map((k) => k.handle.toLowerCase()));
  let imported: Kol[] = [];
  try {
    imported = (await getImported()) as Kol[];
  } catch {
    /* database unavailable: show the file only */
  }
  return [...fromFile, ...imported.filter((k) => k && k.handle && !seen.has(k.handle.toLowerCase()))];
}

/** Latest of: the file's last git change (baked in at build) and the last website import. */
export async function lastSync(): Promise<string> {
  const fileTime = process.env.LAST_SYNC ?? "";
  let importTime: string | null = null;
  try {
    importTime = await getLastImport();
  } catch {
    /* ignore */
  }
  if (!importTime) return fileTime;
  if (!fileTime) return importTime;
  return new Date(importTime) > new Date(fileTime) ? importTime : fileTime;
}
