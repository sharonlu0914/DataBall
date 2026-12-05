"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function NewMessageToast({
  count,
  token,
}: {
  count: number;
  token?: string;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!token || count < 1) return;
    const key = "databall-inbox-toast";
    if (sessionStorage.getItem(key) === token) return;
    sessionStorage.setItem(key, token);
    setShow(true);
    const timer = window.setTimeout(() => setShow(false), 2800);
    return () => window.clearTimeout(timer);
  }, [count, token]);

  if (!show) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-20 z-[70]">
      <Link
        href="/messages"
        className="pointer-events-auto block rounded-xl border border-gold/40 bg-white px-4 py-3 text-sm text-berkeley shadow-[0_12px_30px_rgba(0,50,98,0.18)]"
      >
        <p className="label-ui text-[0.65rem] text-gold-dark">Messages</p>
        <p className="mt-1 font-medium">
          {count === 1 ? "You have a new message." : `You have ${count} new messages.`}
        </p>
      </Link>
    </div>
  );
}
