"use client";

import { unzip } from "fflate";
import Papa from "papaparse";
import { LINKEDIN_FILES, type LinkedInData, type LinkedInKey, type Row } from "@/lib/sources/linkedin";

/** Opens a zip on this device and extracts only the files we name. */
function extract(file: File, wanted: (path: string) => boolean): Promise<Map<string, string>> {
  return file.arrayBuffer().then((buffer) => new Promise((resolve, reject) => {
    unzip(new Uint8Array(buffer), { filter: (f) => wanted(f.name) }, (err, files) => {
      if (err) return reject(new Error("That file isn’t a zip we can open. Upload it exactly as you downloaded it."));
      resolve(new Map(Object.entries(files).map(([name, data]) => [name, new TextDecoder().decode(data)])));
    });
  }));
}

const base = (path: string) => path.split("/").pop() ?? path;

export async function readLinkedInExport(file: File): Promise<LinkedInData> {
  const names = Object.values(LINKEDIN_FILES).map((f) => f.file.toLowerCase());
  const files = await extract(file, (p) => names.includes(base(p).toLowerCase()));
  const data: LinkedInData = {};
  for (const [path, text] of files) {
    const key = (Object.keys(LINKEDIN_FILES) as LinkedInKey[]).find((k) => LINKEDIN_FILES[k].file.toLowerCase() === base(path).toLowerCase())!;
    const rows = Papa.parse<Row>(text.replace(/^\uFEFF/, ""), { header: true, skipEmptyLines: true }).data;
    data[key] = rows.slice(0, 600).map((row) => {
      const clean: Row = {};
      for (const [k, v] of Object.entries(row)) if (typeof v === "string") clean[k.trim()] = v.slice(0, 5000);
      return clean;
    });
  }
  if (data.profile) {
    // The export's profile file also holds a birth date and home address. Leave those behind.
    const keep = ["First Name", "Last Name", "Headline", "Summary", "Geo Location"];
    data.profile = data.profile.slice(0, 1).map((r) => Object.fromEntries(keep.map((k) => [k, r[k] ?? ""])));
  }
  if (!Object.keys(data).length) throw new Error("No LinkedIn data found in that file. Choose the zip that LinkedIn emailed you.");
  return data;
}

type FacebookPost = { timestamp?: number; data?: { post?: string }[] };

export async function readFacebookExport(file: File) {
  const files = await extract(file, (p) => /your_posts[^/]*\.json$/i.test(p));
  if (!files.size) throw new Error("No posts found in that file. When you request the export, choose the JSON format and include Posts.");
  const posts: { time: number; text: string }[] = [];
  for (const text of files.values()) {
    const parsed = JSON.parse(text) as FacebookPost[] | FacebookPost;
    for (const p of Array.isArray(parsed) ? parsed : [parsed]) {
      const raw = p.data?.map((d) => d.post).filter(Boolean).join("\n") ?? "";
      if (!raw.trim() || !p.timestamp) continue;
      posts.push({ time: p.timestamp, text: decode(raw).slice(0, 4000) });
    }
  }
  if (!posts.length) throw new Error("That export has no written posts in it.");
  return posts.sort((a, b) => b.time - a.time).slice(0, 600);
}

/** Facebook writes UTF-8 bytes as if they were Latin-1, which garbles accents and non-Latin scripts. */
function decode(s: string) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(s, (c) => {
      if (c.charCodeAt(0) > 255) throw new Error();
      return c.charCodeAt(0);
    }));
  } catch {
    return s;
  }
}
