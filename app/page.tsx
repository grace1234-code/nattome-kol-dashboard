import kolsData from "@/data/kols.json";
import { getStatuses, hasDatabase } from "@/lib/redis";
import { STATUSES, type Kol, type KolWithStatus, type Status } from "@/lib/types";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function Page() {
  const kols = kolsData as Kol[];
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

  return <Dashboard rows={rows} canSave={hasDatabase() && !dbError} />;
}
