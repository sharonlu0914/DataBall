"use client";

import { useState } from "react";
import type { HomeMatchCard } from "@/lib/types";
import { expectedScore, predictionTake } from "@/lib/elo";

export function EloOutcome({
  nameA,
  nameB,
  pctA,
  pctB,
  eloA,
  eloB,
  comment,
}: {
  nameA: string;
  nameB: string;
  pctA: number;
  pctB: number;
  eloA?: number;
  eloB?: number;
  comment: string;
}) {
  const showA = Math.round(pctA * 1000) / 10;
  const showB = Math.round(pctB * 1000) / 10;
  return (
    <div className="mt-5 border-t border-berkeley/10 pt-4">
      <p className="rounded-md bg-gold/20 px-3 py-2 text-sm leading-6">{comment}</p>
      {eloA != null && eloB != null ? (
        <div className="mt-3 flex justify-between font-mono text-xs text-berkeley/50">
          <span>
            {nameA}: {eloA}
          </span>
          <span>
            {nameB}: {eloB}
          </span>
        </div>
      ) : null}
      <div className="mt-2 flex h-7 overflow-hidden rounded">
        <div
          className="flex items-center justify-center bg-berkeley font-mono text-xs font-bold text-gold"
          style={{ width: `${showA}%` }}
        >
          {showA >= 12 ? `${showA}%` : ""}
        </div>
        <div
          className="flex items-center justify-center bg-berkeley/35 font-mono text-xs font-bold text-berkeley"
          style={{ width: `${showB}%` }}
        >
          {showB >= 12 ? `${showB}%` : ""}
        </div>
      </div>
      <div className="mt-2 flex justify-between text-xs text-berkeley/55">
        <span>
          {nameA} {showA}%
        </span>
        <span>
          {nameB} {showB}%
        </span>
      </div>
    </div>
  );
}

export function PredictButton({
  disabled,
  onClick,
}: {
  disabled?: boolean;
  onClick: () => void;
}) {
  const [squish, setSquish] = useState(false);

  function press() {
    if (disabled || squish) return;
    setSquish(true);
    window.setTimeout(() => {
      setSquish(false);
      onClick();
    }, 140);
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={press}
      className={`label-ui mt-4 rounded-full bg-berkeley px-5 py-2 text-[0.75rem] text-gold will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.34,1.7,0.64,1)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100 ${
        squish ? "scale-90" : "scale-100"
      }`}
    >
      Predict
    </button>
  );
}

function sidesFromMatches(matches: HomeMatchCard[]) {
  const map = new Map<string, { id: string; name: string; elo: number }>();
  for (const match of matches) {
    map.set(match.teamAId, { id: match.teamAId, name: match.teamAName, elo: match.eloA });
    map.set(match.teamBId, { id: match.teamBId, name: match.teamBName, elo: match.eloB });
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function EloPickInner({ matches }: { matches: HomeMatchCard[] }) {
  const sides = sidesFromMatches(matches);
  const [idA, setIdA] = useState(sides[0]?.id ?? "");
  const [idB, setIdB] = useState(sides[1]?.id ?? sides[0]?.id ?? "");
  const [revealed, setRevealed] = useState(false);
  const a = sides.find((row) => row.id === idA);
  const b = sides.find((row) => row.id === idB);
  const ready = Boolean(a && b && a.id !== b.id);
  const pctA = a && b ? expectedScore(a.elo, b.elo) : 0.5;

  if (sides.length < 2) {
    return <p className="text-sm text-berkeley/55">Need two classes on the board to predict.</p>;
  }

  return (
    <div>
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <label className="text-sm">
          <span className="label-ui text-[0.65rem] text-berkeley/45">Class one</span>
          <select
            className="mt-1 w-full rounded-lg border border-berkeley/15 px-3 py-2"
            value={idA}
            onChange={(event) => {
              setIdA(event.target.value);
              setRevealed(false);
            }}
          >
            {sides.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>
        <p className="label-ui hidden pb-3 text-center text-[0.7rem] text-berkeley/35 sm:block">VS</p>
        <label className="text-sm">
          <span className="label-ui text-[0.65rem] text-berkeley/45">Class two</span>
          <select
            className="mt-1 w-full rounded-lg border border-berkeley/15 px-3 py-2"
            value={idB}
            onChange={(event) => {
              setIdB(event.target.value);
              setRevealed(false);
            }}
          >
            {sides.map((row) => (
              <option key={`b-${row.id}`} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {ready ? (
        <>
          <PredictButton disabled={revealed} onClick={() => setRevealed(true)} />
          {revealed && a && b ? (
            <EloOutcome
              nameA={a.name}
              nameB={b.name}
              pctA={pctA}
              pctB={1 - pctA}
              eloA={a.elo}
              eloB={b.elo}
              comment={predictionTake({ nameA: a.name, nameB: b.name, pctA })}
            />
          ) : (
            <p className="mt-3 text-sm text-berkeley/50">Pick two classes, then hit Predict.</p>
          )}
        </>
      ) : (
        <p className="mt-4 text-sm text-berkeley/50">Pick two different classes.</p>
      )}
    </div>
  );
}
