import "server-only";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import {
  SignJWT,
  jwtVerify,
  decodeJwt,
  createRemoteJWKSet,
} from "jose";
import { serverConfig } from "./config";

/**
 * SimpleRFID SSO — "Log in with SimpleRFID" (OpenID Connect, Auth Code + PKCE).
 *
 * Public PKCE client (no secret). We authenticate the user against
 * identity.simplerfid.com, verify the id_token, then read `role` + `StorePermission`
 * from the access token (per the Store Permissions Usage Guide) to gate the UI. The
 * result is stored in a short-lived signed session cookie — no DB needed for identity.
 */

export const AUTH_COOKIES = { session: "sr_session", login: "sr_login" } as const;

export type StorePermission = "view" | "submit" | "approve" | "purchase";
const ALL_PERMISSIONS: StorePermission[] = ["view", "submit", "approve", "purchase"];

export interface SessionUser {
  sub: string;
  name: string;
  email: string;
  role: string | null;
  isAdmin: boolean;
  permissions: StorePermission[];
  /** Kept for IdP logout hint. */
  idToken?: string;
}

const isProd = process.env.NODE_ENV === "production";

function endpoints() {
  const base = serverConfig.oidc.issuer.replace(/\/$/, "");
  return {
    issuer: base,
    authorize: `${base}/connect/authorize`,
    token: `${base}/connect/token`,
    endSession: `${base}/connect/endsession`,
    jwks: `${base}/.well-known/openid-configuration/jwks`,
  };
}

const key = () => new TextEncoder().encode(serverConfig.oidc.sessionSecret);
const b64url = (buf: Buffer) => buf.toString("base64url");

let _jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
const jwks = () => (_jwks ??= createRemoteJWKSet(new URL(endpoints().jwks)));

// ── Login start (PKCE) ───────────────────────────────────────────────────────

/** Builds the authorize URL + a signed "login state" token (verifier/state/nonce). */
export async function buildLogin(): Promise<{ url: string; loginState: string }> {
  const verifier = b64url(crypto.randomBytes(32));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  const state = b64url(crypto.randomBytes(16));
  const nonce = b64url(crypto.randomBytes(16));

  const params = new URLSearchParams({
    client_id: serverConfig.oidc.clientId,
    redirect_uri: serverConfig.oidc.redirectUri,
    response_type: "code",
    scope: serverConfig.oidc.scopes,
    code_challenge: challenge,
    code_challenge_method: "S256",
    state,
    nonce,
  });

  const loginState = await new SignJWT({ verifier, state, nonce })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("10m")
    .sign(key());

  return { url: `${endpoints().authorize}?${params.toString()}`, loginState };
}

export async function readLoginState(token: string) {
  const { payload } = await jwtVerify(token, key());
  return payload as { verifier: string; state: string; nonce: string };
}

// ── Callback: exchange code, verify, build session user ──────────────────────

export async function completeLogin(
  code: string,
  verifier: string,
  nonce: string,
): Promise<SessionUser> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: serverConfig.oidc.redirectUri,
    client_id: serverConfig.oidc.clientId,
    code_verifier: verifier,
  });
  const res = await fetch(endpoints().token, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`token exchange failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }
  const tokens = (await res.json()) as {
    id_token: string;
    access_token: string;
    refresh_token?: string;
  };

  // Verify the id_token (identity + nonce) against the IdP's JWKS.
  const { payload: id } = await jwtVerify(tokens.id_token, jwks(), {
    issuer: endpoints().issuer,
    audience: serverConfig.oidc.clientId,
  });
  if (id.nonce && id.nonce !== nonce) throw new Error("OIDC nonce mismatch");

  // Permissions live on the ACCESS token (per the guide's `decodeJwt(accessToken)`).
  // It came straight from the trusted token endpoint over TLS, so decode (no re-verify).
  let access: Record<string, unknown> = {};
  try {
    access = decodeJwt(tokens.access_token) as Record<string, unknown>;
  } catch {
    /* fall back to id_token claims */
  }

  return toSessionUser(
    { ...id, ...pickClaims(access, id) },
    tokens.id_token,
  );
}

/** role + StorePermission from access token, falling back to id_token. */
function pickClaims(access: Record<string, unknown>, id: Record<string, unknown>) {
  return {
    role: access.role ?? id.role,
    StorePermission: access.StorePermission ?? id.StorePermission,
  };
}

function asArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string" && v) return [v];
  return [];
}

function toSessionUser(claims: Record<string, unknown>, idToken?: string): SessionUser {
  const roles = asArray(claims.role);
  const isAdmin = roles.some((r) => r.toLowerCase() === "admin");
  const permissions = asArray(claims.StorePermission)
    .map((p) => p.toLowerCase())
    .filter((p): p is StorePermission => (ALL_PERMISSIONS as string[]).includes(p));

  return {
    sub: String(claims.sub ?? ""),
    name: String(
      claims.name ??
        claims.given_name ??
        claims.preferred_username ??
        claims.email ??
        "SimpleRFID user",
    ),
    email: String(claims.email ?? ""),
    role: roles[0] ?? null,
    isAdmin,
    permissions,
    idToken,
  };
}

// ── Session cookie ───────────────────────────────────────────────────────────

export async function signSession(user: SessionUser): Promise<string> {
  return await new SignJWT({ user: user as unknown as Record<string, unknown> })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(key());
}

/** Current signed-in user (server-side), or null. */
export async function getSession(): Promise<SessionUser | null> {
  const token = cookies().get(AUTH_COOKIES.session)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return (payload as { user: SessionUser }).user ?? null;
  } catch {
    return null;
  }
}

export function hasPermission(user: SessionUser | null, permission: StorePermission): boolean {
  if (!user) return false;
  return user.isAdmin || user.permissions.includes(permission);
}

export function buildLogoutUrl(idTokenHint?: string): string {
  const params = new URLSearchParams({
    post_logout_redirect_uri: serverConfig.oidc.postLogoutRedirectUri,
    client_id: serverConfig.oidc.clientId,
  });
  if (idTokenHint) params.set("id_token_hint", idTokenHint);
  return `${endpoints().endSession}?${params.toString()}`;
}

export const authCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax" as const,
  path: "/",
};
