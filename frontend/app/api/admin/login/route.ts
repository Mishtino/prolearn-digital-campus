import { NextResponse } from "next/server";
import { verifyAccessToken } from "../../../../lib/verify-identity";
import { authorizeAdministrator } from "../../../../lib/admin-access";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const fail = (status: number) => NextResponse.json({ error: "Administrator sign-in unavailable or unsuccessful." }, { status, headers });

export async function POST(request: Request) {
  if (process.env.PROLEARN_ADMIN_ENABLED !== "true") return fail(503);
  const origin = process.env.PROLEARN_PORTAL_ORIGIN;
  if (!origin || request.headers.get("origin") !== origin) return fail(403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail(415);
  try {
    const raw = await request.text();
    if (raw.length > 4096) return fail(413);
    const { email, password } = JSON.parse(raw);
    if (typeof email !== "string" || email.length > 254 || !email.includes("@") ||
        typeof password !== "string" || !password || password.length > 1024) return fail(400);
    const base = process.env.PROLEARN_AUTH_URL;
    const key = process.env.PROLEARN_AUTH_PUBLIC_KEY;
    if (!base || !key) return fail(503);
    const url = new URL(base);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") return fail(503);
    const result = await fetch(new URL("/auth/v1/token?grant_type=password", url), {
      method: "POST", headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }), cache: "no-store",
      redirect: "error", signal: AbortSignal.timeout(5000)
    });
    if (!result.ok) return fail(result.status === 429 ? 429 : 401);
    const session = await result.json();
    if (typeof session.access_token !== "string" || session.access_token.length > 3500 ||
        !Number.isFinite(session.expires_in) || session.expires_in < 1) return fail(401);
    const identity = await verifyAccessToken(session.access_token);
    if (!identity || !await authorizeAdministrator(identity)) return fail(403);
    const response = NextResponse.json({ authenticated: true }, { headers });
    response.cookies.set("__Host-prolearn-admin", session.access_token, {
      httpOnly: true, secure: true, sameSite: "strict", path: "/",
      maxAge: Math.min(900, Math.floor(session.expires_in))
    });
    return response;
  } catch { return fail(503); }
}
