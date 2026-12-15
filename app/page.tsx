import { getStatuses, hasDatabase } from "@/lib/redis";
import { allKols, lastSync } from "@/lib/kols";
import { STATUSES, type KolWithStatus, type Status } from "@/lib/types";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function Page() {
  const kols = await allKols();
  let statuses: Record<string, string> = {};
  let dbError = false;
  try {
    statuses = await getStatuses();
  } catch {
    dbError = true;
  }

  const rows: KolWithStatus[] = kols.map((k) => {
    const s = statuses[k.handle];
    return { ...k, status: (STATUSES as readonly string[]).includes(s) ? (s as Status) : "待联系" };
  });

  return <Dashboard rows={rows} canSave={hasDatabase() && !dbError} lastSync={await lastSync()} />;
}
