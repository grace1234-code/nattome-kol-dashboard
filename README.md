# Atomic · IG 团购 KOL 追踪

马来西亚 / 新加坡、用中文、有开团购的 IG KOL（粉丝 10K 以上，分 10K–50K、50K–100K、100K+ 三层）。

- 名单：`data/kols.json`（每周的定时任务会在这里加资料并提交，Vercel 会自动重新部署）
- 联系状态：存在 Upstash Redis（Vercel → Storage 连接）
- 密码：Vercel → Settings → Environment Variables → `DASHBOARD_PASSWORD`

## kols.json 每笔资料的栏位

| 栏位 | 说明 |
|---|---|
| week | 加入日期 YYYY-MM-DD |
| name | 显示名称 |
| handle | IG 账号（不含 @），不可重复 |
| ig_url | https://www.instagram.com/<handle>/ |
| country | "MY" 或 "SG" |
| followers | 粉丝数（数字） |
| tier | "10K–50K"、"50K–100K" 或 "100K+"（中间是 en dash –） |
| engagement | 互动率 %（数字），不知道填 null |
| niche | 类型，例如 "宝妈 · 家常料理" |
| groupbuy | 团购记录 |
| contact | 联系方式 |
| reason | 推荐理由 |
| verified | "已核实" 或 "待核实" |
