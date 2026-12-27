/** Shown the moment a tab is chosen, while its content is on the way. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="motion-safe:animate-pulse">
      <div className="h-11 w-52 rounded-xl bg-ink/10" />
      <div className="mt-4 h-5 w-80 max-w-full rounded-md bg-ink/10" />
      <div className="panel mt-8 space-y-5">
        <div className="h-5 w-2/5 rounded-md bg-ink/10" />
        <div className="h-5 w-4/5 rounded-md bg-ink/10" />
        <div className="h-5 w-3/5 rounded-md bg-ink/10" />
        <div className="h-28 rounded-2xl bg-ink/5" />
      </div>
    </div>
  );
}
