import "server-only";

export type OAuthProvider = "github" | "gmail" | "linkedin";

const configs = {
  github: {
    env: "GITHUB", authorize: "https://github.com/login/oauth/authorize", token: "https://github.com/login/oauth/access_token",
    // No scope: read access to public information, which is all we show.
    scope: "", extra: {},
  },
  gmail: {
    env: "GOOGLE", authorize: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token",
    scope: "https://www.googleapis.com/auth/gmail.readonly", extra: { access_type: "offline", prompt: "consent" },
  },
  linkedin: {
    env: "LINKEDIN", authorize: "https://www.linkedin.com/oauth/v2/authorization", token: "https://www.linkedin.com/oauth/v2/accessToken",
    scope: "r_dma_portability_3rd_party", extra: {},
  },
} as const;

export function isOAuthProvider(p: string): p is OAuthProvider {
  return Object.hasOwn(configs, p);
}

export function oauthConfig(provider: OAuthProvider) {
  const c = configs[provider];
  const clientId = process.env[`${c.env}_CLIENT_ID`];
  const clientSecret = process.env[`${c.env}_CLIENT_SECRET`];
  return clientId && clientSecret ? { ...c, clientId, clientSecret } : null;
}

export type Tokens = { accessToken: string; refreshToken: string | null; expiresAt: Date | null };

export async function requestTokens(provider: OAuthProvider, params: Record<string, string>): Promise<Tokens> {
  const c = oauthConfig(provider);
  if (!c) throw new Error("This source is not set up.");
  const res = await fetch(c.token, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, ...params }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error("Access was refused. Try connecting again.");
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : null,
  };
}
