import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

/** Current signed-in user for client components (useAuth). Null when logged out. */
export async function GET() {
  const user = await getSession();
  return NextResponse.json({ user, ssoEnabled: serverConfig.oidc.enabled });
}
