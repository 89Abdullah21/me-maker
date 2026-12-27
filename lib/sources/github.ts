import "server-only";
import { clip, firstLine, httpUrl, stripHtml } from "../text";
import type { Facts, NewActivity } from "../types";

type Repo = {
  id: number; name: string; full_name: string; html_url: string; description: string | null; language: string | null;
  stargazers_count: number; topics?: string[]; fork: boolean; private: boolean; archived: boolean; created_at: string; pushed_at: string;
};
type GhEvent = { id: string; type: string; created_at: string; repo: { name: string }; payload: Record<string, any> };

async function gh<T>(path: string, token?: string | null, accept = "application/vnd.github+json"): Promise<T> {
  const auth = token || process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { accept, "x-github-api-version": "2022-11-28", "user-agent": "portfolio-sync", ...(auth ? { authorization: `Bearer ${auth}` } : {}) },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 404) throw new Error("GitHub has no user with that name.");
  if (res.status === 401) throw new Error("GitHub access has expired. Reconnect GitHub.");
  if (res.status === 403 || res.status === 429) throw new Error("GitHub’s request limit was reached. Try again in an hour.");
  if (!res.ok) throw new Error(`GitHub answered with an error (${res.status}).`);
  return (accept.includes("raw") ? res.text() : res.json()) as Promise<T>;
}

export async function readGithub(username: string, token?: string | null) {
  const u = encodeURIComponent(username);
  const [user, repos, events] = await Promise.all([
    gh<{ login: string; name: string | null; bio: string | null; location: string | null; blog: string | null; html_url: string }>(`/users/${u}`, token),
    gh<Repo[]>(`/users/${u}/repos?type=owner&sort=pushed&per_page=100`, token),
    gh<GhEvent[]>(`/users/${u}/events/public?per_page=100`, token),
  ]);

  const own = repos.filter((r) => !r.fork && !r.private);
  const top = [...own].sort((a, b) => b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at)).slice(0, 8);
  const readmes = new Map(await Promise.all(top.map(async (r) =>
    [r.id, await gh<string>(`/repos/${r.full_name}/readme`, token, "application/vnd.github.raw+json").catch(() => "")] as const)));

  const activities: NewActivity[] = own.map((r) => ({
    externalId: `repo:${r.id}`,
    kind: "project",
    title: r.name,
    body: clip([
      r.description,
      r.language && `Main language: ${r.language}`,
      r.topics?.length && `Topics: ${r.topics.join(", ")}`,
      r.stargazers_count > 0 && `Stars: ${r.stargazers_count}`,
      readmes.get(r.id) && `README:\n${stripHtml(readmes.get(r.id)!)}`,
    ].filter(Boolean).join("\n"), 4000),
    url: r.html_url,
    occurredAt: new Date(r.created_at),
  }));

  for (const e of events) {
    const base = { externalId: `event:${e.id}`, occurredAt: new Date(e.created_at) };
    if (e.type === "ReleaseEvent" && e.payload.release) {
      const r = e.payload.release;
      activities.push({ ...base, kind: "release", title: clip(`Released ${r.name || r.tag_name} of ${e.repo.name}`, 200), body: clip(r.body ?? "", 4000), url: httpUrl(r.html_url) });
    } else if (e.type === "PullRequestEvent" && e.payload.action === "opened" && !e.repo.name.toLowerCase().startsWith(`${user.login.toLowerCase()}/`)) {
      const pr = e.payload.pull_request;
      activities.push({
        ...base, kind: "contribution",
        title: clip(pr?.title ? `${pr.title} (${e.repo.name})` : `Pull request #${e.payload.number} to ${e.repo.name}`, 200),
        body: clip(pr?.body ?? "", 3000),
        url: httpUrl(pr?.html_url) ?? `https://github.com/${e.repo.name}/pull/${e.payload.number}`,
      });
    }
  }

  const counts = new Map<string, number>();
  for (const r of own) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  const blog = user.blog ? httpUrl(/^https?:/i.test(user.blog) ? user.blog : `https://${user.blog}`) : null;
  const facts: Facts = {
    name: user.name ?? undefined,
    headline: user.bio ? firstLine(user.bio, 140) : undefined,
    location: user.location ?? undefined,
    skills: [...counts].sort((a, b) => b[1] - a[1]).map(([l]) => l).slice(0, 12),
    links: [{ label: "GitHub", url: user.html_url }, ...(blog ? [{ label: "Website", url: blog }] : [])],
  };
  return { label: user.login, facts, activities };
}
