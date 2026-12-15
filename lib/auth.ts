// Shared by middleware (edge) and route handlers (node): Web Crypto works in both.

export const AUTH_COOKIE = "kol_auth";

export async function tokenFor(password: string): Promise<string> {
  const data = new TextEncoder().encode(`nattome-kol:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function isValidToken(token: string | undefined): Promise<boolean> {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password || !token) return false;
  return token === (await tokenFor(password));
}
