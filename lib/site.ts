/** Rename the product here. The logo, titles and copy all read from this file. */
export const site = {
  name: "Afterword",
  tagline: "You did the work. Here’s the write-up.",
  description:
    "Afterword turns your LinkedIn posts, GitHub projects, certificates and notes into a portfolio, then keeps it alive with articles about what you do.",
};

export function siteUrl() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
