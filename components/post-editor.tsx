"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { deletePost, rewrite, savePost, type PostInput } from "@/app/dashboard/actions";
import type { Evidence } from "@/lib/types";
import { Notice } from "./notice";
import { EvidenceList } from "./ui";
import { useAction } from "./use-action";

// Only needed for the preview, so it is fetched when the preview is first opened.
const Markdown = dynamic(() => import("./markdown").then((m) => m.Markdown), { loading: () => <p className="text-soft">Loading preview…</p> });

type Props = { post: PostInput & { id: string; status: "draft" | "published" }; href: string; from: Evidence[]; ai: boolean };

export function PostEditor({ post, href, from, ai }: Props) {
  const router = useRouter();
  const { act, busy, pending, message, setMessage } = useAction();
  const { id, status, ...initial } = post;
  const [v, setV] = useState<PostInput>(initial);
  const [tags, setTags] = useState(post.tags.join(", "));
  const [before, setBefore] = useState<PostInput | null>(null);
  const [request, setRequest] = useState("");
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const set = (change: Partial<PostInput>) => { setV((old) => ({ ...old, ...change })); setDirty(true); };
  const current = (): PostInput => ({ ...v, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = (next?: "draft" | "published", said = "Saved.") =>
    act(next ?? "save", () => savePost(id, current(), next), () => { setDirty(false); return said; });

  const redo = () => act("rewrite", () => rewrite(id, current(), request), ({ article }) => {
    setBefore(current());
    setV(article);
    setTags(article.tags.join(", "));
    setRequest("");
    setDirty(true);
    return "Rewritten, not saved yet.";
  });

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
      <div className="panel min-w-0">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <button className="btn-line" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button>
          <span className="grow" />
          <button className="btn-line" disabled={pending} onClick={() => save()}>{busy === "save" ? "Saving…" : "Save"}</button>
          {status === "published"
            ? <button className="btn-line" disabled={pending} onClick={() => save("draft", "Taken down. It’s a draft again.")}>Unpublish</button>
            : <button className="btn-pen" disabled={pending} onClick={() => save("published", "Published.")}>{busy === "published" ? "Publishing…" : "Publish"}</button>}
        </div>
        <div className="mb-5 flex flex-wrap items-center gap-x-5">
          <Notice message={message} />
          {before && <button className="btn-text" onClick={() => { setV(before); setTags(before.tags.join(", ")); setBefore(null); setMessage(null); }}>Undo rewrite</button>}
          {status === "published" && <a className="btn-text" href={href}>View article</a>}
        </div>

        {preview ? (
          <article>
            <h1 className="mb-8 text-4xl leading-[1.08] font-extrabold tracking-[-0.03em]">{v.title}</h1>
            <Markdown>{v.body}</Markdown>
          </article>
        ) : (
          <div className="space-y-5">
            <label className="label">Title<textarea rows={2} className="field mt-1.5 resize-none text-2xl leading-tight font-bold tracking-tight" value={v.title} onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })} maxLength={200} /></label>
            <label className="label">Summary<textarea rows={2} className="field mt-1.5 font-normal" value={v.summary} onChange={(e) => set({ summary: e.target.value })} maxLength={400} /></label>
            <label className="label">Article<textarea className="field mt-1.5 min-h-[60vh] font-serif text-lg leading-[1.75] font-normal" value={v.body} onChange={(e) => set({ body: e.target.value })} /></label>
            <p className="hint">Use # for headings, **bold** and *italic*.</p>
            <label className="label">Topics, separated by commas<input className="field mt-1.5 font-normal" value={tags} onChange={(e) => { setTags(e.target.value); setDirty(true); }} /></label>
          </div>
        )}
      </div>

      <aside className="space-y-5">
        <section className="rounded-3xl p-6" style={{ background: v.gaps.length ? "var(--feed)" : "var(--linkedin)" }}>
          <h2 className="text-lg font-bold tracking-tight">{v.gaps.length ? "Questions for you" : "Change something"}</h2>
          {v.gaps.length > 0 && <p className="mt-1 text-sm">Answer any that you can, then rewrite. Skip the rest.</p>}
          <div className="mt-4 space-y-4">
            {v.gaps.map((g, i) => (
              <label key={g.question} className="block text-[15px] font-semibold">{g.question}
                <textarea rows={2} className="field mt-1.5 font-normal" value={g.answer} maxLength={2000} onChange={(e) => set({ gaps: v.gaps.map((x, n) => (n === i ? { ...x, answer: e.target.value } : x)) })} />
              </label>
            ))}
            <label className="block text-[15px] font-semibold">{v.gaps.length ? "Anything else to change?" : "What should be different?"}
              <textarea rows={2} className="field mt-1.5 font-normal" value={request} maxLength={1000} onChange={(e) => setRequest(e.target.value)} placeholder="Shorter, and start with the result" />
            </label>
            <button className="btn-line w-full" disabled={pending || !ai || (!request.trim() && !v.gaps.some((g) => g.answer.trim()))} onClick={redo}>
              {busy === "rewrite" ? "Rewriting, about a minute…" : "Rewrite"}
            </button>
            {!ai && <p className="hint">Rewriting is off until an AI key is added to the app.</p>}
          </div>
        </section>
        {from.length > 0 && <section className="rounded-3xl bg-white p-6 text-[15px] [&_a]:text-pen"><h2 className="mb-3 text-lg font-bold tracking-tight">Based on</h2><EvidenceList evidence={from} /></section>}
        <button className="btn-danger px-6" disabled={pending} onClick={() => confirm("Delete this article? This can’t be undone.") && act("delete", () => deletePost(id), () => { setDirty(false); router.push("/dashboard/writing"); })}>Delete article</button>
      </aside>
    </div>
  );
}
