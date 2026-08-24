import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { serverConfig } from "@/lib/config";
import {
  AUTH_COOKIES,
  authCookieOptions,
  completeLogin,
  readLoginState,
  signSession,
} from "@/lib/auth";

export const runtime = "nodejs";

/** OIDC redirect target: exchanges the code, verifies, sets the session cookie. */
export async function GET(req: Request) {
  const base = serverConfig.app.baseUrl;
  const url = new URL(req.url);
  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/?login_error=${encodeURIComponent(reason)}`, base));

  const err = url.searchParams.get("error");
  if (err) return fail(err);

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const loginCookie = cookies().get(AUTH_COOKIES.login)?.value;
  if (!code || !state || !loginCookie) return fail("missing_params");

  try {
    const ls = await readLoginState(loginCookie);
    if (ls.state !== state) return fail("state_mismatch");

    const user = await completeLogin(code, ls.verifier, ls.nonce);
    const session = await signSession(user);

    const res = NextResponse.redirect(new URL("/account", base));
    res.cookies.set(AUTH_COOKIES.session, session, { ...authCookieOptions, maxAge: 3600 });
    res.cookies.set(AUTH_COOKIES.login, "", { ...authCookieOptions, maxAge: 0 });
    return res;
  } catch (e) {
    console.error("[auth] callback failed:", (e as Error).message);
    return fail("login_failed");
  }
}
