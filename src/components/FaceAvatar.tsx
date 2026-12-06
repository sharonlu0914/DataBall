function seedFrom(name: string) {
  let hash = 2166136261;
  for (const ch of name.trim().toLowerCase()) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const FACES = [
  { eyes: "dots", mouth: "smile" },
  { eyes: "dots", mouth: "line" },
  { eyes: "dots", mouth: "oh" },
  { eyes: "sleepy", mouth: "smile" },
  { eyes: "wink", mouth: "smile" },
  { eyes: "arcs", mouth: "smile" },
  { eyes: "dots", mouth: "frown" },
  { eyes: "round", mouth: "grin" },
  { eyes: "dots", mouth: "smirk" },
  { eyes: "sleepy", mouth: "line" },
  { eyes: "arcs", mouth: "oh" },
  { eyes: "wink", mouth: "grin" },
] as const;

function Eyes({ kind }: { kind: (typeof FACES)[number]["eyes"] }) {
  if (kind === "sleepy") {
    return (
      <>
        <path d="M13 17h6" />
        <path d="M25 17h6" />
      </>
    );
  }
  if (kind === "wink") {
    return (
      <>
        <circle cx="16" cy="17" r="1.6" fill="currentColor" stroke="none" />
        <path d="M25 17h6" />
      </>
    );
  }
  if (kind === "arcs") {
    return (
      <>
        <path d="M13 18c1.4-2 3.6-2 5 0" />
        <path d="M26 18c1.4-2 3.6-2 5 0" />
      </>
    );
  }
  if (kind === "round") {
    return (
      <>
        <circle cx="16" cy="17" r="2.2" fill="none" />
        <circle cx="28" cy="17" r="2.2" fill="none" />
      </>
    );
  }
  return (
    <>
      <circle cx="16" cy="17" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="28" cy="17" r="1.6" fill="currentColor" stroke="none" />
    </>
  );
}

function Mouth({ kind }: { kind: (typeof FACES)[number]["mouth"] }) {
  if (kind === "line") return <path d="M17 27h10" />;
  if (kind === "oh") return <circle cx="22" cy="27.5" r="2.4" fill="none" />;
  if (kind === "frown") return <path d="M16 29c2-2.4 10-2.4 12 0" />;
  if (kind === "grin") return <path d="M15 25.5c2.4 5 11.6 5 14 0" />;
  if (kind === "smirk") return <path d="M18 27c3 3 8 2.4 10 0" />;
  return <path d="M16 26c2.2 3.4 9.8 3.4 12 0" />;
}

export function FaceAvatar({ name, className = "h-11 w-11" }: { name: string; className?: string }) {
  const label = name.trim();
  const face = FACES[seedFrom(label || "empty") % FACES.length];

  return (
    <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-berkeley text-gold ${className}`}>
      <svg viewBox="0 0 44 44" className="h-full w-full" aria-hidden="true" fill="none">
        <g
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={label ? 1 : 0.35}
        >
          <Eyes kind={face.eyes} />
          <Mouth kind={face.mouth} />
        </g>
      </svg>
    </span>
  );
}
