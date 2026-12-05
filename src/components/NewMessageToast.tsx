"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const TOASTED_KEY = "databall-toasted-ids";
const HELLO_KEY = "databall-inbox-hello";

function readToasted(): string[] {
  try {
    const raw = sessionStorage.getItem(TOASTED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeToasted(ids: string[]) {
  sessionStorage.setItem(TOASTED_KEY, JSON.stringify([...new Set(ids)]));
}

export function NewMessageToast({
  count,
  ids = [],
  token,
}: {
  count: number;
  ids?: string[];
  token?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [n, setN] = useState(count);
  const hideTimer = useRef<number>(0);

  function flash(nextCount: number) {
    if (pathname.startsWith("/messages")) return;
    if (nextCount < 1) return;
    setN(nextCount);
    setShow(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setShow(false), 2800);
  }

  function note(unreadIds: string[], unreadCount: number, force = false) {
    if (unreadCount < 1 || unreadIds.length === 0) return;
    const toasted = readToasted();
    const fresh = unreadIds.filter((id) => !toasted.includes(id));
    if (!force && fresh.length === 0) return;
    writeToasted([...toasted, ...unreadIds]);
    flash(unreadCount);
  }

  useEffect(() => {
    if (token && sessionStorage.getItem(HELLO_KEY) !== token) {
      sessionStorage.setItem(HELLO_KEY, token);
      note(ids, count, true);
    } else {
      note(ids, count);
    }
    return () => window.clearTimeout(hideTimer.current);
    // first paint from the server only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    async function tick() {
      const res = await fetch("/api/inbox", { cache: "no-store" });
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as { unread?: number; ids?: string[] };
      const unreadIds = data.ids ?? [];
      const unreadCount = data.unread ?? unreadIds.length;
      const toasted = readToasted();
      const fresh = unreadIds.filter((id) => !toasted.includes(id));
      if (fresh.length) {
        router.refresh();
        note(unreadIds, unreadCount);
      } else if (unreadCount === 0 && toasted.length) {
        writeToasted([]);
        router.refresh();
      }
    }
    const timer = window.setInterval(() => void tick(), 12000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [router]);

  if (!show) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-20 z-[70]">
      <Link
        href="/messages"
        className="pointer-events-auto block rounded-xl border border-gold/40 bg-white px-4 py-3 text-sm text-berkeley shadow-[0_12px_30px_rgba(0,50,98,0.18)]"
      >
        <p className="label-ui text-[0.65rem] text-gold-dark">Messages</p>
        <p className="mt-1 font-medium">
          {n === 1 ? "You have a new message." : `You have ${n} new messages.`}
        </p>
      </Link>
    </div>
  );
}
