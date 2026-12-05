"use client";

import { useEffect } from "react";

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function recentsY() {
  const el = document.getElementById("recents");
  if (!el) return window.scrollY + window.innerHeight;
  return el.getBoundingClientRect().top + window.scrollY - 96;
}

function slowScrollTo(targetY: number, duration = 1400) {
  const start = window.scrollY;
  const end = Math.max(0, targetY);
  const delta = end - start;
  if (Math.abs(delta) < 4) return;
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  const t0 = performance.now();
  function frame(now: number) {
    const t = Math.min(1, (now - t0) / duration);
    window.scrollTo(0, start + delta * easeInOutCubic(t));
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      root.style.scrollBehavior = previous;
    }
  }
  requestAnimationFrame(frame);
}

export function HomeScrollCue() {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.code !== "Space" && event.code !== "PageDown") return;
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.closest("input, textarea, select, button, a, [contenteditable='true']"))) return;
      event.preventDefault();
      const dest = recentsY();
      if (window.scrollY + 64 < dest) {
        slowScrollTo(dest, 1500);
      } else {
        slowScrollTo(window.scrollY + window.innerHeight * 0.72, 1100);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <button
      type="button"
      aria-label="See recents"
      className="absolute left-1/2 top-[calc(100svh-4.35rem-5.5rem)] z-10 -translate-x-1/2 text-gold drop-shadow-[0_2px_8px_rgba(0,0,0,0.55)] transition hover:text-white"
      onClick={() => slowScrollTo(recentsY(), 1500)}
    >
      <svg className="h-11 w-11 animate-bounce" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M6 9l6 6 6-6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
