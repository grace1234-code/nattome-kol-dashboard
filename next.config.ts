import type { NextConfig } from "next";
import { execSync } from "node:child_process";

// "Last sync" = when the KOL list (data/kols.json) last changed in git.
// Falls back to the build time if git history isn't available.
function lastSync(): string {
  try {
    const out = execSync("git log -1 --format=%cI -- data/kols.json", { encoding: "utf8" }).trim();
    if (out) return out;
  } catch {
    /* no git */
  }
  return new Date().toISOString();
}

const nextConfig: NextConfig = {
  env: { LAST_SYNC: lastSync() },
};

export default nextConfig;
