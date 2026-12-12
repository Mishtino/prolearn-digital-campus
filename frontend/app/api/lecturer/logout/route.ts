import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const origin = process.env.PROLEARN_PORTAL_ORIGIN;
  if (!origin || request.headers.get("origin") !== origin)
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers });
  const response = NextResponse.json({ authenticated: false }, { headers });
  response.cookies.set("__Host-prolearn-lecturer", "", {
    httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 0
  });
  return response;
}
