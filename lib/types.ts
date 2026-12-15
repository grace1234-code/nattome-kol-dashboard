export type Country = "MY" | "SG";
export type Tier = "10K–50K" | "50K–100K" | "100K+";

export const STATUSES = ["待联系", "已联系", "洽谈中", "已合作", "不合适"] as const;
export type Status = (typeof STATUSES)[number];

/** One KOL, as stored in data/kols.json. The weekly task appends 5 of these. */
export type Kol = {
  week: string; // YYYY-MM-DD the KOL was added
  name: string;
  handle: string; // IG handle without @
  ig_url: string;
  country: Country;
  followers: number;
  tier: Tier;
  engagement: number | null; // percent, e.g. 3.2
  niche: string;
  groupbuy: string;
  contact: string;
  reason: string;
  verified: "已核实" | "待核实";
};

export type KolWithStatus = Kol & { status: Status };
