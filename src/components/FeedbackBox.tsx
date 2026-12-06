"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function FeedbackBox({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: note }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Could not send. Try again.");
      return;
    }
    setSent(true);
    setNote("");
  }

  return (
    <>
      <button
        type="button"
        className="group relative mt-6 inline-flex min-h-12 min-w-[16rem] items-center justify-center overflow-hidden bg-gold px-10 py-3 font-heading text-xl tracking-wide text-berkeley transition-colors duration-700 ease-in-out hover:text-gold"
        onClick={() => {
          setOpen(true);
          setSent(false);
          setError("");
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[160%] bg-[linear-gradient(to_left,#fff_0%,#fff_58%,rgba(255,255,255,0.55)_78%,transparent_100%)] translate-x-full transition-transform duration-700 ease-in-out group-hover:translate-x-[-8%]"
        />
        <span className="relative">Contact us</span>
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-berkeley/45 p-4 sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-black/10 bg-paper p-5 text-berkeley shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label-ui text-[0.7rem] text-gold-dark">Contact us</p>
                <p className="mt-1 text-sm text-berkeley/70">Notes, bugs, ideas — the desk reads these.</p>
              </div>
              <button type="button" className="text-berkeley/40 hover:text-berkeley" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            {!signedIn ? (
              <p className="mt-4 text-sm">
                Sign in first, then send a note.{" "}
                <Link href="/account" className="text-gold-dark hover:underline">
                  Log in
                </Link>
              </p>
            ) : sent ? (
              <p className="mt-4 text-sm">Got it. If we reply, it will show up in Messages.</p>
            ) : (
              <form
                className="mt-4 space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void send();
                }}
              >
                <textarea
                  className="h-32 w-full rounded-xl border border-berkeley/15 bg-white px-3 py-2 text-sm"
                  placeholder="What’s on your mind?"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={2000}
                  required
                />
                {error ? <p className="text-sm text-gold-dark">{error}</p> : null}
                <button
                  type="submit"
                  disabled={busy || !note.trim()}
                  className="label-ui rounded-full bg-berkeley px-4 py-2 text-[0.7rem] text-gold transition-transform duration-200 ease-[cubic-bezier(0.34,1.7,0.64,1)] active:scale-90 disabled:opacity-40 disabled:active:scale-100"
                >
                  {busy ? "Sending" : "Send"}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}

export function FeedbackDesk({
  notes,
}: {
  notes: {
    id: string;
    email: string;
    name?: string;
    body: string;
    createdAt: string;
    replies: { id: string; body: string; createdAt: string }[];
  }[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Record<string, boolean>>({});

  async function reply(id: string) {
    const text = draft[id]?.trim();
    if (!text) return;
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, reply: text }),
    });
    if (!res.ok) return;
    setDone((prev) => ({ ...prev, [id]: true }));
    setDraft((prev) => ({ ...prev, [id]: "" }));
    router.refresh();
  }

  if (notes.length === 0) {
    return <p className="text-sm text-berkeley/60">No feedback yet.</p>;
  }

  return (
    <ul className="space-y-4">
      {notes.map((note) => (
        <li key={note.id} className="rounded-xl border border-berkeley/10 bg-white p-4">
          <p className="text-xs uppercase tracking-widest text-berkeley/45">{note.createdAt.slice(0, 10)}</p>
          <p className="mt-1 text-sm font-medium">
            {note.name || note.email}{" "}
            <span className="font-normal text-berkeley/50">{note.email}</span>
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{note.body}</p>
          {note.replies.map((row) => (
            <p key={row.id} className="mt-2 rounded-md bg-gold/15 px-3 py-2 text-sm">
              Reply · {row.body}
            </p>
          ))}
          <div className="mt-3 flex gap-2">
            <input
              className="flex-1 rounded-lg border border-berkeley/15 px-3 py-2 text-sm"
              placeholder="Reply…"
              value={draft[note.id] ?? ""}
              onChange={(event) => setDraft((prev) => ({ ...prev, [note.id]: event.target.value }))}
            />
            <button
              type="button"
              className="label-ui rounded-full bg-berkeley px-3 py-2 text-[0.7rem] text-gold transition-transform duration-200 ease-[cubic-bezier(0.34,1.7,0.64,1)] active:scale-90"
              onClick={() => void reply(note.id)}
            >
              {done[note.id] ? "Sent" : "Reply"}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
