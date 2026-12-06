"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`.toUpperCase();
}

export function AccountProfile({
  name,
  email,
  role,
  photoUrl,
  saved,
  nameError,
}: {
  name: string;
  email: string;
  role: "editor" | "viewer";
  photoUrl?: string;
  saved?: boolean;
  nameError?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(Boolean(nameError));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(photoUrl);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    const data = new FormData();
    data.append("file", file);
    try {
      const res = await fetch("/api/auth/avatar", { method: "POST", body: data });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error || "Upload failed");
      setPreview(json.url);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-start">
      <div className="shrink-0 text-center">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          onChange={(event) => void onFile(event.target.files?.[0])}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="group relative h-28 w-28 overflow-hidden rounded-full ring-2 ring-berkeley/10 transition hover:ring-gold disabled:opacity-60 sm:h-32 sm:w-32"
          aria-label="Upload profile photo"
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-berkeley font-heading text-4xl text-gold">
              {initials(name)}
            </span>
          )}
          <span className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-berkeley/80 via-berkeley/10 to-transparent pb-3 opacity-0 transition group-hover:opacity-100">
            <span className="label-ui text-[0.6rem] text-gold">{busy ? "Uploading" : "Change"}</span>
          </span>
        </button>
        <p className="mt-3 text-xs text-berkeley/45">{busy ? "Uploading…" : "Click to upload a photo"}</p>
        {error ? <p className="mt-1 max-w-[10rem] text-xs text-gold-dark">{error}</p> : null}
      </div>

      <div className="w-full min-w-0 space-y-7 pt-1">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <p className="label-ui text-[0.65rem] text-berkeley/40">Display name</p>
            {editing ? null : (
              <button
                type="button"
                className="text-xs text-berkeley/45 hover:text-gold-dark"
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
            )}
          </div>
          {editing ? (
            <form action="/api/auth/profile" method="post" className="mt-2 flex flex-wrap items-center gap-2">
              <input
                name="name"
                defaultValue={name}
                required
                maxLength={40}
                autoFocus
                className="min-w-[12rem] flex-1 rounded-lg border border-berkeley/15 bg-paper/60 px-3 py-2 text-lg"
              />
              <button type="submit" className="label-ui rounded-full bg-berkeley px-4 py-2 text-[0.7rem] text-gold">
                Save
              </button>
              <button
                type="button"
                className="text-sm text-berkeley/45 hover:text-berkeley"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
            </form>
          ) : (
            <h2 className="mt-1 font-heading text-3xl capitalize leading-tight">{name}</h2>
          )}
          {saved ? <p className="mt-2 text-sm text-gold-dark">Name saved.</p> : null}
          {nameError ? <p className="mt-2 text-sm text-gold-dark">Enter a name.</p> : null}
        </div>

        <div>
          <p className="label-ui text-[0.65rem] text-berkeley/40">Email</p>
          <p className="mt-1 break-all text-base text-berkeley/80">{email}</p>
        </div>

        <div>
          <p className="label-ui text-[0.65rem] text-berkeley/40">Account role</p>
          <p className="mt-2">
            {role === "editor" ? (
              <span className="label-ui inline-block rounded-full bg-gold/20 px-3 py-1 text-[0.65rem] text-gold-dark">
                Editor
              </span>
            ) : (
              <span className="label-ui inline-block rounded-full border border-berkeley/15 px-3 py-1 text-[0.65rem] text-berkeley/55">
                Viewer
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
