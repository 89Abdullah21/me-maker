import { clip, firstLine, httpUrl } from "../text";
import type { Facts, NewActivity } from "../types";

/** One row of LinkedIn data. The export CSVs and the data-portability API use the same column names. */
export type Row = Record<string, string>;

/** Files read from the export, and the matching API domain. Nothing else in the archive is touched. */
export const LINKEDIN_FILES = {
  profile: { file: "Profile.csv", domain: "PROFILE" },
  positions: { file: "Positions.csv", domain: "POSITIONS" },
  skills: { file: "Skills.csv", domain: "SKILLS" },
  education: { file: "Education.csv", domain: "EDUCATION" },
  certifications: { file: "Certifications.csv", domain: "CERTIFICATIONS" },
  projects: { file: "Projects.csv", domain: "PROJECTS" },
  shares: { file: "Shares.csv", domain: "MEMBER_SHARE_INFO" },
} as const;
export type LinkedInKey = keyof typeof LINKEDIN_FILES;
export type LinkedInData = Partial<Record<LinkedInKey, Row[]>>;

const pick = (row: Row, ...names: string[]) => {
  for (const n of names) if (typeof row[n] === "string" && row[n].trim()) return row[n].trim();
  return "";
};

function date(s: string): Date | null {
  if (!s) return null;
  // Shares use "2026-03-04 09:12:33" (UTC). Certificates use "Mar 2026" or "2026".
  const d = new Date(/^\d{4}-\d\d-\d\d \d\d:/.test(s) ? `${s.replace(" ", "T").replace(/ UTC$/, "")}Z` : /^[A-Za-z]{3,9} \d{4}$/.test(s) ? `1 ${s} UTC` : s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** In the export, every line break inside a post comes wrapped in quotation marks. */
function cleanPost(s: string) {
  return s.replace(/"?\r?\n"?/g, "\n").replace(/""/g, '"').replace(/\n{3,}/g, "\n\n").trim();
}

export function readLinkedIn(data: LinkedInData): { facts: Facts; activities: NewActivity[] } {
  const p = data.profile?.[0] ?? {};
  const facts: Facts = {
    name: [pick(p, "First Name"), pick(p, "Last Name")].filter(Boolean).join(" ") || undefined,
    headline: pick(p, "Headline") || undefined,
    summary: clip(pick(p, "Summary"), 3000) || undefined,
    location: pick(p, "Geo Location") || undefined,
    skills: (data.skills ?? []).map((r) => pick(r, "Name")).filter(Boolean).slice(0, 60),
    experience: (data.positions ?? []).map((r) => ({
      role: pick(r, "Title"),
      org: pick(r, "Company Name"),
      start: pick(r, "Started On"),
      end: pick(r, "Finished On"),
      description: clip(pick(r, "Description"), 1500),
    })).filter((x) => x.role || x.org).slice(0, 30),
    education: (data.education ?? []).map((r) => ({
      school: pick(r, "School Name"),
      degree: pick(r, "Degree Name"),
      start: pick(r, "Start Date"),
      end: pick(r, "End Date"),
    })).filter((x) => x.school).slice(0, 15),
  };

  const activities: NewActivity[] = [];
  for (const r of data.shares ?? []) {
    const text = cleanPost(pick(r, "ShareCommentary", "Share Commentary"));
    const when = date(pick(r, "Date"));
    const link = httpUrl(pick(r, "ShareLink", "Share Link"));
    if (!text || !when) continue;
    activities.push({ externalId: `share:${link ?? when.toISOString()}`, kind: "post", title: firstLine(text), body: clip(text, 4000), url: link, occurredAt: when });
  }
  for (const r of data.certifications ?? []) {
    const name = pick(r, "Name");
    if (!name) continue;
    const authority = pick(r, "Authority");
    activities.push({
      externalId: `cert:${name}:${authority}`, kind: "certificate", title: clip(name, 200),
      body: authority ? `Issued by ${authority}` : "", url: httpUrl(pick(r, "Url", "URL")),
      occurredAt: date(pick(r, "Started On")) ?? new Date(0),
    });
  }
  for (const r of data.projects ?? []) {
    const title = pick(r, "Title");
    if (!title) continue;
    activities.push({
      externalId: `project:${title}`, kind: "project", title: clip(title, 200), body: clip(pick(r, "Description"), 4000),
      url: httpUrl(pick(r, "Url", "URL")), occurredAt: date(pick(r, "Started On")) ?? new Date(0),
    });
  }
  return { facts, activities };
}

/** Reads the same data through LinkedIn's Member Snapshot API. Available to EEA members only. */
export async function fetchLinkedIn(token: string) {
  const data: LinkedInData = {};
  await Promise.all((Object.keys(LINKEDIN_FILES) as LinkedInKey[]).map(async (key) => {
    const rows: Row[] = [];
    for (let start = 0; start < 30; start++) {
      const res = await fetch(`https://api.linkedin.com/rest/memberSnapshotData?q=criteria&domain=${LINKEDIN_FILES[key].domain}&start=${start}`, {
        headers: { authorization: `Bearer ${token}`, "linkedin-version": "202312" },
        signal: AbortSignal.timeout(20_000),
        cache: "no-store",
      });
      if (res.status === 401) throw new Error("LinkedIn access has expired. Reconnect LinkedIn.");
      if (res.status === 404) break; // "No data found for this memberId": past the last page.
      if (!res.ok) throw new Error(`LinkedIn answered with an error (${res.status}).`);
      const page = (await res.json()) as { elements?: { snapshotData?: Row[] }[]; paging?: { links?: { rel: string }[] } };
      rows.push(...(page.elements?.[0]?.snapshotData ?? []));
      if (!page.paging?.links?.some((l) => l.rel === "next")) break;
    }
    data[key] = rows;
  }));
  return readLinkedIn(data);
}
