export function Notice({ message, className = "" }: { message: { ok: boolean; text: string } | null; className?: string }) {
  return (
    <div aria-live="polite" className={message ? className : ""}>
      {message && <p className={`font-semibold ${message.ok ? "text-ink" : "text-danger"}`}>{message.text}</p>}
    </div>
  );
}
