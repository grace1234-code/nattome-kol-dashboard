"use client";

import { useEffect, useMemo, useState } from "react";
import { STATUSES, type KolWithStatus, type Status } from "@/lib/types";

type View = "overview" | "list" | "pipeline" | "find" | "notes";
const VIEWS: { id: View; icon: string; label: string }[] = [
  { id: "overview", icon: "🏠", label: "总览" },
  { id: "list", icon: "✨", label: "KOL 名单" },
  { id: "pipeline", icon: "🤝", label: "合作进度" },
  { id: "find", icon: "🔎", label: "搜 KOL" },
  { id: "notes", icon: "📖", label: "使用说明" },
];

function fmtFollowers(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "—";
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}K` : String(n);
}

function fmtSync(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${g("year")}-${g("month")}-${g("day")} ${g("hour")}:${g("minute")}`;
}

function safeUrl(u: string): string | null {
  return /^https?:\/\//.test(u) ? u : null;
}

export default function Dashboard({ rows: initial, canSave, lastSync }: { rows: KolWithStatus[]; canSave: boolean; lastSync: string }) {
  const LAST_SYNC = lastSync;
  const [rows, setRows] = useState(initial);
  const [view, setView] = useState<View>("overview");
  const [tier, setTier] = useState("");
  const [country, setCountry] = useState("");
  const [status, setStatusFilter] = useState("");
  const [week, setWeek] = useState("");
  const [q, setQ] = useState("");
  const [saveError, setSaveError] = useState("");

  // Keep the open page in the URL so a copied link opens the same page.
  useEffect(() => {
    const sync = () => {
      const h = window.location.hash.slice(1) as View;
      if (VIEWS.some((v) => v.id === h)) setView(h);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function go(v: View) {
    setView(v);
    history.replaceState(null, "", `#${v}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const weeks = useMemo(() => [...new Set(rows.map((r) => r.week).filter(Boolean))].sort().reverse(), [rows]);
  const latest = weeks[0] ?? "";
  const latestRows = rows.filter((r) => r.week === latest);
  const latestDone = latestRows.filter((r) => r.status !== "待联系").length;

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length])) as Record<Status, number>;
  const stats = {
    total: rows.length,
    small: rows.filter((r) => r.tier === "10K–50K").length,
    big: rows.filter((r) => r.tier === "50K–100K").length,
    huge: rows.filter((r) => r.tier === "100K+").length,
    my: rows.filter((r) => r.country === "MY").length,
    sg: rows.filter((r) => r.country === "SG").length,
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
          (!needle || `${r.name} ${r.handle} ${r.niche} ${r.groupbuy}`.toLowerCase().includes(needle)),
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

  function openListWithStatus(s: Status) {
    setTier(""); setCountry(""); setWeek(""); setQ(""); setStatusFilter(s);
    go("list");
  }

  const card = (r: KolWithStatus) => <KolCard key={r.handle} r={r} canSave={canSave} onStatus={changeStatus} />;
  const errors = (
    <>
      {!canSave && <p className="err">数据库还没连接，联系状态暂时不能保存。请在 Vercel 的 Storage 连接 Upstash Redis。</p>}
      {saveError && <p className="err">{saveError}</p>}
    </>
  );

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <p className="brand-name">Atomic <span>KOL</span></p>
          <p className="brand-sub">IG 团购 DASHBOARD</p>
        </div>
        <nav className="nav" aria-label="页面">
          {VIEWS.map((v) => (
            <button key={v.id} className={view === v.id ? "active" : ""} onClick={() => go(v.id)} aria-current={view === v.id ? "page" : undefined}>
              <span className="icon" aria-hidden>{v.icon}</span>
              {v.label}
              {v.id === "list" && <span className="count">{rows.length}</span>}
            </button>
          ))}
        </nav>
        <div className="side-widget">
          <p className="eyebrow">最新一批进度</p>
          <div className="bar"><i style={{ width: latestRows.length ? `${(latestDone / latestRows.length) * 100}%` : "0%" }} /></div>
          <p className="small">{latestRows.length ? `${latestDone} / ${latestRows.length} 已联系` : "等待第一批 KOL"}</p>
          <p className="eyebrow sync-label">上次同步</p>
          <p className="sync-time">{fmtSync(LAST_SYNC)} <span>MYT</span></p>
          <form method="post" action="/api/logout" className="logout">
            <button className="btn small" type="submit">登出</button>
          </form>
        </div>
      </aside>

      <main className="main">
        {view === "overview" && (
          <>
            <h1 className="page-title">总览</h1>
            <p className="page-lede">
              目前累计 <b>{stats.total}</b> 位 KOL，其中 10K–50K 有 <b>{stats.small}</b> 位、50K–100K 有 <b>{stats.big}</b> 位、100K+ 有 <b>{stats.huge}</b> 位，已合作 <b>{byStatus["已合作"]}</b> 位。
              {latest ? <> 最近一批加入于 <b>{latest}</b>。</> : " 第一批会在周一自动加入。"}
            </p>
            <p className="sync-pill">🔄 上次同步：{fmtSync(LAST_SYNC)}（马来西亚时间）</p>
            {errors}
            <div className="stats">
              <Stat accent label="累计 KOL" value={stats.total} sub="每周一新增 5 位" />
              <Stat label="10K–50K" value={stats.small} sub="小型 KOL" />
              <Stat label="50K–100K" value={stats.big} sub="中型 KOL" />
              <Stat label="100K+" value={stats.huge} sub="大型 KOL" />
              <Stat label="马来西亚" value={stats.my} sub="MY" />
              <Stat label="新加坡" value={stats.sg} sub="SG" />
            </div>

            <h2 className="section-title">联系进度</h2>
            <div className="pipeline">
              {STATUSES.map((s) => (
                <button key={s} className="card pipe" onClick={() => openListWithStatus(s)}>
                  <span className={`status s-${s}`} style={{ backgroundImage: "none", paddingRight: 14 }}>{s}</span>
                  <p className="num">{byStatus[s]}</p>
                </button>
              ))}
            </div>

            <h2 className="section-title">最新一批{latest ? ` · ${latest}` : ""}</h2>
            {latestRows.length ? <div className="grid">{latestRows.map(card)}</div> : <div className="card empty">还没有 KOL。名单会在每周一早上自动加入 5 位。</div>}
          </>
        )}

        {view === "list" && (
          <>
            <h1 className="page-title">KOL 名单</h1>
            <p className="page-lede">每周新增的 IG 团购 KOL 都在这里。直接在卡片右上角更新联系状态，同事打开就能看到。</p>
            {errors}
            <div className="chips" role="group" aria-label="粉丝层级">
              {[["", "全部"], ["10K–50K", "10K–50K"], ["50K–100K", "50K–100K"], ["100K+", "100K+"]].map(([v, l]) => (
                <button key={v} className={`chip${tier === v ? " on" : ""}`} onClick={() => setTier(v)}>{l}</button>
              ))}
            </div>
            <div className="toolbar">
              <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索名字、账号、类型…" aria-label="搜索" />
              <select className="select" value={country} onChange={(e) => setCountry(e.target.value)} aria-label="地区">
                <option value="">所有地区</option>
                <option value="MY">马来西亚</option>
                <option value="SG">新加坡</option>
              </select>
              <select className="select" value={status} onChange={(e) => setStatusFilter(e.target.value)} aria-label="联系状态">
                <option value="">所有状态</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className="select" value={week} onChange={(e) => setWeek(e.target.value)} aria-label="加入日期">
                <option value="">所有日期</option>
                {weeks.map((w) => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
            {shown.length ? (
              <div className="grid">{shown.map(card)}</div>
            ) : (
              <div className="card empty">{rows.length ? "没有符合筛选条件的 KOL。" : "还没有 KOL。名单会在每周一早上自动加入 5 位。"}</div>
            )}
          </>
        )}

        {view === "pipeline" && (
          <>
            <h1 className="page-title">合作进度</h1>
            <p className="page-lede">按联系状态分组，一眼看到谁还没联系、谁在谈、谁已经合作。</p>
            {errors}
            {(["洽谈中", "已联系", "待联系", "已合作", "不合适"] as Status[]).map((s) => {
              const list = rows.filter((r) => r.status === s);
              return (
                <section key={s}>
                  <h2 className="section-title">{s} · {list.length}</h2>
                  {list.length ? <div className="grid">{list.map(card)}</div> : <div className="card empty" style={{ padding: 28 }}>暂时没有。</div>}
                </section>
              );
            })}
          </>
        )}

        {view === "find" && <FindView handles={rows.map((r) => r.handle)} />}

        {view === "notes" && (
          <>
            <h1 className="page-title">使用说明</h1>
            <p className="page-lede">名单怎么来、数字怎么算、团队怎么一起用。</p>
            <div className="card notes">
              <h3>名单怎么来</h3>
              <p>每周一早上自动找 5 位在马来西亚或新加坡、用中文创作、近期有开团购的 IG KOL，粉丝 10K 以上（小型优先），不会重复。</p>
              <h3>层级</h3>
              <p>10K–50K 为小型 KOL，50K–100K 为中型 KOL，100K 以上为大型 KOL。低于 10K 的不收录。</p>
              <h3>互动率</h3>
              <p>最近贴文的平均（点赞 + 留言）÷ 粉丝数。</p>
              <h3>“待核实”是什么</h3>
              <p>粉丝数只来自第三方网站或旧资料的会标“待核实”。联系前请先到 IG 确认粉丝数和最近贴文。</p>
              <h3>联系状态</h3>
              <p>在卡片右上角选择：待联系 → 已联系 → 洽谈中 → 已合作，不合适的标“不合适”。改了会自动保存，所有同事都看得到。</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: number; sub: string; accent?: boolean }) {
  return (
    <div className={`card stat${accent ? " accent" : ""}`}>
      <p className="eyebrow" style={{ margin: 0 }}>{label}</p>
      <p className="num">{value}</p>
      <p className="sub">{sub}</p>
    </div>
  );
}

function KolCard({ r, canSave, onStatus }: { r: KolWithStatus; canSave: boolean; onStatus: (h: string, s: Status) => void }) {
  const [copied, setCopied] = useState(false);
  const url = safeUrl(r.ig_url);
  const handle = r.handle.replace(/^@/, "");

  async function copyContact() {
    try {
      await navigator.clipboard.writeText(r.contact && r.contact !== "IG DM" ? r.contact : `@${handle}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  return (
    <article className="card kol">
      <div className="kol-top">
        <div className="tags">
          <span className={`tag ${r.tier === "10K–50K" ? "blue" : r.tier === "50K–100K" ? "pink" : "amber"}`}>{r.tier}</span>
          <span className="tag grey">{r.country === "MY" ? "马来西亚" : r.country === "SG" ? "新加坡" : r.country}</span>
        </div>
        <select
          className={`status s-${r.status}`}
          aria-label={`${r.name} 的联系状态`}
          value={r.status}
          disabled={!canSave}
          onChange={(e) => onStatus(r.handle, e.target.value as Status)}
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <h3 className="kol-name">{r.name || handle}</h3>
      <p className="kol-handle">@{handle}{r.niche ? ` · ${r.niche}` : ""}</p>

      <div className="facts">
        <div className="fact">
          <span className="k">粉丝</span>
          <span className="v">{fmtFollowers(r.followers)}{r.verified !== "已核实" && <small>待核实</small>}</span>
        </div>
        <div className="fact">
          <span className="k">互动率</span>
          <span className="v">{r.engagement == null ? "—" : `${r.engagement.toFixed(1)}%`}</span>
        </div>
        <div className="fact">
          <span className="k">加入</span>
          <span className="v">{r.week}</span>
        </div>
      </div>

      {r.groupbuy && <p className="body"><b>团购：</b>{r.groupbuy}</p>}
      {r.reason && <p className="body"><b>推荐：</b>{r.reason}</p>}
      {r.contact && <p className="body"><b>联系：</b>{r.contact}</p>}

      <div className="actions">
        {url && <a className="btn" href={url} target="_blank" rel="noopener noreferrer">打开 IG</a>}
        <button className="btn primary" onClick={copyContact}>{copied ? "已复制 ✓" : "复制联系方式"}</button>
      </div>
    </article>
  );
}

function FindView({ handles }: { handles: string[] }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string; skipped?: string[] } | null>(null);
  const skipList = handles.length ? handles.join("、") : "（目前没有）";

  async function doImport() {
    setResult(null);
    let parsed: unknown;
    try {
      const start = text.indexOf("[");
      const end = text.lastIndexOf("]");
      parsed = JSON.parse(start >= 0 && end > start ? text.slice(start, end + 1) : text);
    } catch {
      setResult({ ok: false, msg: "看不懂这段内容：请贴 [ 开头、] 结尾的整段。" });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "导入失败");
      const added: string[] = body.added ?? [];
      setResult({ ok: added.length > 0, msg: added.length ? `已导入 ${added.length} 位：${added.map((h) => "@" + h).join("、")}。页面会自动刷新。` : "没有导入新的 KOL。", skipped: body.skipped });
      if (added.length) { setText(""); setTimeout(() => window.location.reload(), 2500); }
    } catch (e) {
      setResult({ ok: false, msg: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="page-title">搜 KOL</h1>
      <p className="page-lede">在这页打开 Chrome 的 Claude 侧边栏，输入 <b>照这页做</b>，它会去 Instagram 找 5 位新的 KOL，再回来这页导入。</p>

      <div className="card notes" id="claude-instructions">
        <h3>给 Claude 的指示</h3>
        <p>你是在帮 Atomic 找 Instagram 团购 KOL（产品：Nattome 护胃营养餐，RM138–300+）。请按顺序做：</p>
        <h3>1. 去 Instagram 找 5 位新的 KOL</h3>
        <p>开一个新分页打开 https://www.instagram.com ，搜索“团购”“开团”“马来西亚团购”“新加坡团购”“#大马宝妈”等关键字和 hashtag，点进账号看粉丝数、简介和最近几篇贴文。</p>
        <p>条件（全部符合才算）：用中文（华文）发内容；在马来西亚或新加坡；有在做团购 / 开团 / group buy（贴文有开团、简介有团购群或下单链接等）；粉丝 10K 以上（10K–100K 优先，预算有限；100K 以上也可以，但每批最多 1 位）；适合健康、食品、家庭类产品（宝妈、家常料理、美食、养生、生活类）；互动率越高越好。</p>
        <p>慢慢来，每个账号之间停几秒，总共看不超过 50 个账号。不要关注、点赞、留言或私讯任何人。如果 Instagram 要求验证或说操作太频繁，马上停下来告诉我。</p>
        <p><b>跳过这些已经有的账号：</b>{skipList}</p>
        <h3>2. 回到这一页导入</h3>
        <p>找满 5 位就停（不够就给几位算几位）。回到这个分页，把结果用下面的 JSON 格式填进下方的“导入”框，然后按“导入”按钮。看到“已导入”就完成了，最后告诉我导入了谁。</p>
        <pre className="json-example">{`[
  {
    "name": "显示名称",
    "handle": "IG 账号，不要 @",
    "country": "MY 或 SG",
    "followers": 23400,
    "engagement": 3.2,
    "niche": "例如 宝妈 · 家常料理",
    "groupbuy": "看到的团购记录",
    "contact": "简介里的 email / WhatsApp，没有就写 IG DM",
    "reason": "一两句为什么适合护胃营养餐"
  }
]`}</pre>
        <p>engagement = 最近 6 篇贴文平均（点赞 + 留言）÷ 粉丝 × 100。</p>
      </div>

      <h2 className="section-title" id="import">导入</h2>
      <div className="card notes">
        <textarea
          className="import-box"
          aria-label="导入 KOL（JSON）"
          placeholder="把 [ 开头、] 结尾的结果贴在这里"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
        />
        <div className="actions">
          <button className="btn primary" onClick={doImport} disabled={busy || !text.trim()}>{busy ? "导入中…" : "导入"}</button>
        </div>
        {result && (
          <div className={result.ok ? "import-ok" : "err"} role="status">
            <p style={{ margin: "12px 0 0" }}>{result.msg}</p>
            {result.skipped && result.skipped.length > 0 && <p style={{ margin: "6px 0 0" }}>没导入：{result.skipped.join("；")}</p>}
          </div>
        )}
      </div>
    </>
  );
}
