import "server-only";
import { clip, stripHtml } from "../text";
import type { NewActivity } from "../types";

// Only messages matching this search are ever requested. The rest of the inbox is never read.
export const GMAIL_SEARCH =
  'newer_than:2y -category:promotions subject:("certificate of" OR "your certificate" OR "certificate of completion" OR "course completed" OR "you completed" OR "registration confirmed" OR "registration confirmation" OR "you\'re registered" OR "you are registered" OR "thanks for attending" OR "thank you for attending" OR "speaker confirmation")';

async function gmail<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me${path}`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (res.status === 401) throw new Error("Gmail access has expired. Reconnect Gmail.");
  if (!res.ok) throw new Error(`Gmail answered with an error (${res.status}).`);
  return res.json();
}

type Message = { id: string; snippet: string; internalDate: string; payload: { headers: { name: string; value: string }[] } };

export async function gmailAddress(token: string) {
  return (await gmail<{ emailAddress: string }>("/profile", token)).emailAddress;
}

export async function readGmail(token: string): Promise<NewActivity[]> {
  const found = await gmail<{ messages?: { id: string }[] }>(`/messages?maxResults=50&q=${encodeURIComponent(GMAIL_SEARCH)}`, token);
  const messages: Message[] = [];
  const ids = found.messages ?? [];
  for (let i = 0; i < ids.length; i += 10) {
    messages.push(...await Promise.all(ids.slice(i, i + 10).map((m) =>
      gmail<Message>(`/messages/${m.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`, token))));
  }
  return messages.map((m) => {
    const header = (n: string) => m.payload.headers.find((h) => h.name.toLowerCase() === n)?.value ?? "";
    const subject = header("subject") || "(no subject)";
    return {
      externalId: m.id,
      kind: /certificat|complet/i.test(subject) ? "certificate" : "event",
      title: clip(subject, 200),
      body: clip(`From: ${header("from").replace(/<[^>]*>/, "").trim()}\n${stripHtml(m.snippet)}`, 1000),
      url: null,
      occurredAt: new Date(Number(m.internalDate)),
    };
  });
}
