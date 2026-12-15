export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const unset = !process.env.DASHBOARD_PASSWORD || error === "unset";

  return (
    <div className="login-wrap">
      <div className="card login">
        <p className="brand-name">Atomic <span>KOL</span></p>
        <p className="brand-sub">IG 团购 DASHBOARD</p>
        <form method="post" action="/api/login">
          {unset && <p className="err">还没设定密码：请在 Vercel 的 Environment Variables 加上 DASHBOARD_PASSWORD，然后重新部署。</p>}
          {error === "wrong" && <p className="err">密码不对，请再试一次。</p>}
          <input className="input" type="password" name="password" placeholder="输入密码" aria-label="密码" required autoFocus />
          <button className="btn primary" type="submit">进入</button>
        </form>
      </div>
    </div>
  );
}
