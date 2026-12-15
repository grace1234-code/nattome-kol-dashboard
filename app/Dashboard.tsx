"use client";

import { useMemo, useState } from "react";
import { STATUSES, type KolWithStatus, type Status } from "@/lib/types";

function fmtFollowers(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "—";
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}K` : String(n);
}

function safeUrl(u: string): string | null {
  return /^https?:\/\//.test(u) ? u : null;
}

export default function Dashboard({ rows: initial, canSave }: { rows: KolWithStatus[]; canSave: boolean }) {
  const [rows, setRows] = useState(initial);
  const [week, setWeek] = useState("");
  const [tier, setTier] = useState("");
  const [country, setCountry] = useState("");
  const [status, setStatusFilter] = useState("");
  const [q, setQ] = useState("");
  const [saveError, setSaveError] = useState("");

  const weeks = useMemo(() => [...new Set(rows.map((r) => r.week).filter(Boolean))].sort().reverse(), [rows]);
  const latest = weeks[0] ?? "—";

  const stats = {
    total: rows.length,
    latestCount: rows.filter((r) => r.week === latest).length,
    small: rows.filter((r) => r.tier === "10K–50K").length,
    big: rows.filter((r) => r.tier === "50K–100K").length,
    my: rows.filter((r) => r.country === "MY").length,
    sg: rows.filter((r) => r.country === "SG").length,
    deals: rows.filter((r) => r.status === "已合作").length,
  };

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter(
        (r) =>
          (!week || r.week === week) &&
          (!tier || r.tier === tier) &&
          (!country || r.country === country) &&
          (!status || r.status === status) &&
          (!needle || `${r.name} ${r.handle} ${r.niche}`.toLowerCase().includes(needle)),
      )
      .sort((a, b) => b.week.localeCompare(a.week) || (b.engagement ?? 0) - (a.engagement ?? 0));
  }, [rows, week, tier, country, status, q]);

  async function changeStatus(handle: string, next: Status) {
    const before = rows;
    setRows((rs) => rs.map((r) => (r.handle === handle ? { ...r, status: next } : r)));
    setSaveError("");
    try {
      const res = await fetch("/api/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle, status: next }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "保存失败");
      }
    } catch (e) {
      setRows(before);
      setSaveError(`状态没有保存：${(e as Error).message}`);
    }
  }

  return (
    <div className="wrap">
      <div className="top">
        <div>
          <h1>Nattome 护胃营养餐 · IG 团购 KOL 追踪</h1>
          <p className="lede">
            目前累计 <b>{stats.total}</b> 位 KOL，其中 10K–50K 有 <b>{stats.small}</b> 位、50K–100K 有 <b>{stats.big}</b> 位，已合作 <b>{stats.deals}</b> 位。最近一批加入于 <b>{latest}</b>。
          </p>
        </div>
        <form method="post" action="/api/logout">
          <button className="btn" type="submit">登出</button>
        </form>
      </div>

      <div className="tiles">
        <Tile label="累计 KOL" value={stats.total} sub="每周新增 5 位" />
        <Tile label="最近一周新增" value={stats.latestCount} sub={latest} />
        <Tile label="10K–50K 粉丝" value={stats.small} sub="小型 KOL" />
        <Tile label="50K–100K 粉丝" value={stats.big} sub="中型 KOL" />
        <Tile label="马来西亚" value={stats.my} sub="MY" />
        <Tile label="新加坡" value={stats.sg} sub="SG" />
      </div>

      <h2>KOL 名单</h2>
      <div className="filters">
        <label>
          搜索
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="名字 / 账号 / 类型" />
        </label>
        <label>
          加入日期
          <select value={week} onChange={(e) => setWeek(e.target.value)}>
            <option value="">全部</option>
            {weeks.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </label>
        <label>
          粉丝层级
          <select value={tier} onChange={(e) => setTier(e.target.value)}>
            <option value="">全部</option>
            <option value="10K–50K">10K–50K</option>
            <option value="50K–100K">50K–100K</option>
          </select>
        </label>
        <label>
          地区
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">全部</option>
            <option value="MY">马来西亚</option>
            <option value="SG">新加坡</option>
          </select>
        </label>
        <label>
          联系状态
          <select value={status} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">全部</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      {!canSave && <p className="err">数据库还没连接，联系状态暂时不能保存。请在 Vercel 的 Storage 连接 Upstash Redis。</p>}
      {saveError && <p className="err">{saveError}</p>}

      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>加入日期</th>
              <th>KOL</th>
              <th>地区</th>
              <th className="r">粉丝</th>
              <th>层级</th>
              <th className="r">互动率</th>
              <th className="wide">团购记录</th>
              <th>联系方式</th>
              <th className="wide">推荐理由</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const url = safeUrl(r.ig_url);
              return (
                <tr key={r.handle}>
                  <td>{r.week}</td>
                  <td>
                    {url ? <a href={url} target="_blank" rel="noopener noreferrer">{r.name || r.handle}</a> : r.name || r.handle}
                    <span className="handle">@{r.handle.replace(/^@/, "")}</span>
                    {r.niche && <span className="handle">{r.niche}</span>}
                  </td>
                  <td>{r.country === "MY" ? "马来西亚" : r.country === "SG" ? "新加坡" : r.country}</td>
                  <td className="r">
                    {fmtFollowers(r.followers)}
                    {r.verified !== "已核实" && <span className="warn">待核实</span>}
                  </td>
                  <td><span className="tag">{r.tier}</span></td>
                  <td className="r">{r.engagement == null ? "—" : `${r.engagement.toFixed(1)}%`}</td>
                  <td>{r.groupbuy || "—"}</td>
                  <td>{r.contact || "—"}</td>
                  <td>{r.reason || "—"}</td>
                  <td>
                    <select
                      aria-label={`${r.name} 的联系状态`}
                      value={r.status}
                      disabled={!canSave}
                      onChange={(e) => changeStatus(r.handle, e.target.value as Status)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty">还没有 KOL。名单会在每周一自动加入 5 位。</p>}
        {rows.length > 0 && shown.length === 0 && <p className="empty">没有符合筛选条件的 KOL。</p>}
      </div>

      <details>
        <summary>说明：层级、互动率和数据来源</summary>
        <p>层级按 IG 粉丝数划分：10K–50K 为小型，50K–100K 为中型。超过 100K 或低于 10K 的不收录。</p>
        <p>互动率 = 最近贴文的平均（点赞 + 留言）÷ 粉丝数。数据来自公开网页和第三方统计，标“待核实”的请在联系前到 IG 上确认。</p>
        <p>名单每周一自动加入 5 位：用中文创作、在马来西亚或新加坡、近期有开团购的账号。</p>
      </details>
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="card">
      <p className="label">{label}</p>
      <p className="num">{value}</p>
      <p className="sub">{sub}</p>
    </div>
  );
}
