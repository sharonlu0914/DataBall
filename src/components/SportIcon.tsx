import type { ReactNode } from "react";
import type { Sport } from "@/lib/types";

const svg = {
  viewBox: "0 0 24 24",
  fill: "none",
  "aria-hidden": true as const,
};

function Frame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      {...svg}
      className={`inline-block h-[1em] w-[1em] shrink-0 align-[-0.12em] ${className ?? ""}`}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function BadmintonMark() {
  return (
    <Frame>
      <path d="M12 13.6 8.2 4.2" />
      <path d="M12 13.6 12 3.6" />
      <path d="M12 13.6 15.8 4.2" />
      <path d="M9 6.4 12 7.4 15 6.4" />
      <path d="M10.4 15.6c.5 2.6 2.8 3.8 4.2 2.5 1.5-1.3.6-3.8-1.4-4.5-1.3-.4-2.7.4-2.8 2Z" />
    </Frame>
  );
}

function BasketballMark() {
  return (
    <Frame>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 3.75v16.5" />
      <path d="M3.75 12h16.5" />
      <path d="M6.2 5.8c2.4 2.2 2.4 10.2 0 12.4" />
      <path d="M17.8 5.8c-2.4 2.2-2.4 10.2 0 12.4" />
    </Frame>
  );
}

function SoccerMark() {
  return (
    <Frame>
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 8.4 14.6 10.2 13.6 13.2h-3.2L9.4 10.2Z" />
      <path d="M12 8.4V3.75" />
      <path d="m14.6 10.2 4.6-1.2" />
      <path d="m13.6 13.2 2.9 4.4" />
      <path d="M10.4 13.2 7.5 17.6" />
      <path d="M9.4 10.2 4.8 9" />
    </Frame>
  );
}

function FrisbeeMark() {
  return (
    <Frame>
      <ellipse cx="12" cy="12" rx="9" ry="5.4" />
      <ellipse cx="12" cy="12" rx="5.2" ry="2.6" />
      <path d="M4.2 10.4c2.2-1.4 13.4-1.4 15.6 0" />
    </Frame>
  );
}

export function SportIcon({ sport }: { sport: Sport }) {
  if (sport === "badminton") return <BadmintonMark />;
  if (sport === "basketball") return <BasketballMark />;
  if (sport === "soccer") return <SoccerMark />;
  return <FrisbeeMark />;
}
