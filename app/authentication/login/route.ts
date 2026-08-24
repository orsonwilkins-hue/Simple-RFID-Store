import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { AUTH_COOKIES, authCookieOptions, buildLogin } from "@/lib/auth";

export const runtime = "nodejs";

/** Starts "Log in with SimpleRFID": PKCE + redirect to the identity server. */
export async function GET() {
  if (!serverConfig.oidc.enabled) {
    return NextResponse.json({ error: "SSO is not configured" }, { status: 500 });
  }
  const { url, loginState } = await buildLogin();
  const res = NextResponse.redirect(url);
  // Short-lived cookie holding the PKCE verifier + state + nonce for the callback.
  res.cookies.set(AUTH_COOKIES.login, loginState, { ...authCookieOptions, maxAge: 600 });
  return res;
}
