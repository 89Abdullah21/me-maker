import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { siteUrl } from "@/lib/site";
import { isOAuthProvider, oauthConfig } from "@/lib/sources/oauth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!(await getUser())) return NextResponse.redirect(new URL("/sign-in", req.url));
  const config = isOAuthProvider(provider) ? oauthConfig(provider) : null;
  if (!config) return NextResponse.redirect(new URL("/dashboard/sources?error=setup", req.url));

  const state = randomBytes(24).toString("base64url");
  (await cookies()).set(`connect_${provider}`, state, {
    httpOnly: true, secure: siteUrl().startsWith("https"), sameSite: "lax", maxAge: 600, path: "/api/connect",
  });
  const url = new URL(config.authorize);
  url.search = new URLSearchParams({
    client_id: config.clientId, redirect_uri: `${siteUrl()}/api/connect/${provider}/callback`, response_type: "code", state,
    ...(config.scope ? { scope: config.scope } : {}), ...config.extra,
  }).toString();
  return NextResponse.redirect(url);
}
