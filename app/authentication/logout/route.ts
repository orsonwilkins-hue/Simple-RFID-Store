import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { AUTH_COOKIES, authCookieOptions, buildLogoutUrl, getSession } from "@/lib/auth";

export const runtime = "nodejs";

/** Clears the local session and ends the SimpleRFID session at the identity server. */
export async function GET() {
  const user = await getSession();
  const res = NextResponse.redirect(buildLogoutUrl(user?.idToken));
  res.cookies.set(AUTH_COOKIES.session, "", { ...authCookieOptions, maxAge: 0 });
  return res;
}
