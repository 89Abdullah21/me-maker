import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { siteUrl } from "@/lib/site";
import { gmailAddress } from "@/lib/sources/gmail";
import { isOAuthProvider, requestTokens } from "@/lib/sources/oauth";
import { saveSource, syncSource } from "@/lib/sync";

export const maxDuration = 120;

async function accountLabel(provider: string, token: string) {
  if (provider === "gmail") return gmailAddress(token);
  if (provider === "linkedin") return "account";
  const res = await fetch("https://api.github.com/user", { headers: { authorization: `Bearer ${token}`, "user-agent": "portfolio-sync" } });
  if (!res.ok) throw new Error("GitHub did not confirm the account.");
  return ((await res.json()) as { login: string }).login;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const back = (query: string) => NextResponse.redirect(new URL(`/dashboard/sources?${query}`, req.url));
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL("/sign-in", req.url));
  if (!isOAuthProvider(provider)) return back("error=setup");

  const jar = await cookies();
  const expected = jar.get(`connect_${provider}`)?.value;
  jar.delete({ name: `connect_${provider}`, path: "/api/connect" });
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return back("error=cancelled");
  if (!expected || expected !== req.nextUrl.searchParams.get("state")) return back("error=expired");

  try {
    const t = await requestTokens(provider, {
      grant_type: "authorization_code", code, redirect_uri: `${siteUrl()}/api/connect/${provider}/callback`,
    });
    const source = await saveSource({
      userId: user.id, provider, label: await accountLabel(provider, t.accessToken), mode: "live",
      accessToken: t.accessToken, refreshToken: t.refreshToken, tokenExpiresAt: t.expiresAt,
    });
    await syncSource(source);
    return back(`connected=${provider}`);
  } catch (e) {
    console.error(`Connecting ${provider} failed:`, e);
    return back("error=refused");
  }
}
