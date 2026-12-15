import { Redis } from "@upstash/redis";

const STATUS_KEY = "kol:status";

// Vercel's Upstash integration sets KV_REST_API_*; a direct Upstash setup sets UPSTASH_REDIS_REST_*.
function client(): Redis | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export function hasDatabase(): boolean {
  return client() !== null;
}

export async function getStatuses(): Promise<Record<string, string>> {
  const redis = client();
  if (!redis) return {};
  return (await redis.hgetall<Record<string, string>>(STATUS_KEY)) ?? {};
}

export async function setStatus(handle: string, status: string): Promise<void> {
  const redis = client();
  if (!redis) throw new Error("no database");
  await redis.hset(STATUS_KEY, { [handle]: status });
}

// KOLs imported from the dashboard's "搜 KOL" page (found with Claude in Chrome).
const IMPORT_KEY = "kol:imported";
const LAST_IMPORT_KEY = "kol:last_import";

export async function getImported(): Promise<unknown[]> {
  const redis = client();
  if (!redis) return [];
  const all = (await redis.hgetall<Record<string, unknown>>(IMPORT_KEY)) ?? {};
  return Object.values(all).map((v) => (typeof v === "string" ? JSON.parse(v) : v));
}

export async function addImported(rows: { handle: string }[]): Promise<void> {
  const redis = client();
  if (!redis) throw new Error("no database");
  const fields: Record<string, string> = {};
  for (const r of rows) fields[r.handle.toLowerCase()] = JSON.stringify(r);
  await redis.hset(IMPORT_KEY, fields);
  await redis.set(LAST_IMPORT_KEY, new Date().toISOString());
}

export async function getLastImport(): Promise<string | null> {
  const redis = client();
  if (!redis) return null;
  return (await redis.get<string>(LAST_IMPORT_KEY)) ?? null;
}
