export const PROVIDERS = ["linkedin", "github", "gmail", "facebook", "feed", "note"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const providerName: Record<Provider, string> = {
  linkedin: "LinkedIn",
  github: "GitHub",
  gmail: "Gmail",
  facebook: "Facebook",
  feed: "Blog or feed",
  note: "Note",
};

/** Things a source knows about the person, as opposed to things that happened. */
export type Facts = {
  name?: string;
  headline?: string;
  summary?: string;
  location?: string;
  skills?: string[];
  experience?: Experience[];
  education?: Education[];
  links?: Link[];
};

export type Experience = { role: string; org: string; start: string; end: string; description: string };
export type Education = { school: string; degree: string; start: string; end: string };
export type Link = { label: string; url: string };

/** A public pointer back to where a claim came from. */
export type Evidence = { provider: Provider; title: string; url: string | null; date: string | null };

export type Portfolio = {
  name: string;
  headline: string;
  bio: string;
  location: string;
  skills: { name: string; evidence: Evidence[] }[];
  projects: { title: string; description: string; url: string | null; evidence: Evidence[] }[];
  highlights: { title: string; detail: string; date: string | null; evidence: Evidence[] }[];
  experience: Experience[];
  education: Education[];
  links: Link[];
  /** Set when the AI could not run: why, for the owner only. */
  note?: string;
};

export type Gap = { question: string; answer: string };
export type Autopilot = "off" | "draft" | "publish";
export type Theme = "paper" | "night" | "blueprint";

export type NewActivity = {
  externalId: string;
  kind: string;
  title: string;
  body: string;
  url: string | null;
  occurredAt: Date;
};

export type Result<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };
