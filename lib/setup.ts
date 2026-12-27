import "server-only";

/** Names of required settings the deployment doesn't have. Only names, never values. */
export function missingSettings() {
  if (process.env.NODE_ENV !== "production") return [];
  // Outside Vercel the app falls back to a local database, so only the secret is required there.
  const required = process.env.VERCEL ? ["BETTER_AUTH_SECRET", "DATABASE_URL"] : ["BETTER_AUTH_SECRET"];
  return required.filter((name) => !process.env[name]);
}
