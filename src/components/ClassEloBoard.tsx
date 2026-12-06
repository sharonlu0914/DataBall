"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/Ui";
import { EloOutcome, PredictButton } from "@/components/EloPrediction";
import { expectedScore, predictionTake } from "@/lib/elo";
import type { RatingBranch, RatingsFile, RubberRecord } from "@/lib/ratings-store";

const COLORS = ["#003262", "#FDB515", "#2D6A4F", "#C4820E", "#6C4C9F", "#8C1515"];

function classHref(code: string) {
  return `/classes/${code.trim().toLowerCase()}`;
}

function Chart({ history, focus }: { history: RatingBranch["history"]; focus: string | null }) {
  const teams = Object.keys(history[0]?.ratings ?? {}).sort();
  if (teams.length === 0 || history.length < 2) return null;
  const padL = 42;
  const padR = 56;
  const padT = 16;
  const padB = 30;
  const step = 62;
  const w = padL + Math.max(history.length - 1, 1) * step + padR;
  const h = Math.max(w, 360);
  const values = history.flatMap((snap) => teams.map((t) => snap.ratings[t]));
  const lo = Math.floor((Math.min(...values) - 20) / 10) * 10;
  const hi = Math.ceil((Math.max(...values) + 20) / 10) * 10;
  const x = (i: number) => padL + (i * (w - padL - padR)) / Math.max(1, history.length - 1);
  const y = (v: number) => padT + ((hi - v) / (hi - lo)) * (h - padT - padB);
  const order = focus ? [...teams.filter((t) => t !== focus), focus] : teams;
  const ticks = 4;
  const tickVals = Array.from({ length: ticks + 1 }, (_, i) => lo + ((hi - lo) * i) / ticks);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Elo over time">
      {tickVals.map((val) => (
        <g key={val}>
          <line x1={padL} x2={w - padR} y1={y(val)} y2={y(val)} stroke="#003262" strokeOpacity="0.08" />
          <text x={padL - 8} y={y(val) + 4} textAnchor="end" className="fill-berkeley/45" fontSize="11">
            {Math.round(val)}
          </text>
        </g>
      ))}
      {history.map((snap, i) => (
        <text key={snap.round} x={x(i)} y={h - 8} textAnchor="middle" className="fill-berkeley/55" fontSize="11">
          {snap.label.replace("Group period ", "P")}
        </text>
      ))}
      {order.map((team) => {
        const ti = teams.indexOf(team);
        const lit = !focus || focus === team;
        const pts = history.map((snap, i) => `${x(i).toFixed(1)},${y(snap.ratings[team]).toFixed(1)}`).join(" ");
        const last = history[history.length - 1].ratings[team];
        return (
          <g key={team} opacity={lit ? 1 : 0.18}>
            <polyline
              fill="none"
              stroke={COLORS[ti % COLORS.length]}
              strokeWidth={focus === team ? 3.4 : 2.4}
              points={pts}
            />
            <text
              x={w - padR + 6}
              y={y(last) + 4}
              fontSize={focus === team ? 13 : 12}
              fontWeight={focus === team ? 700 : 500}
              fill={COLORS[ti % COLORS.length]}
            >
              {team}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ClassEloBoard({
  file,
  records,
}: {
  file: RatingsFile;
  records: Record<string, RubberRecord>;
}) {
  const [kind, setKind] = useState<"plain" | "margin">("plain");
  const [focus, setFocus] = useState<string | null>(null);
  const [predA, setPredA] = useState(file.plain.ratings[0]?.team ?? "");
  const [predB, setPredB] = useState(file.plain.ratings[1]?.team ?? "");
  const [revealed, setRevealed] = useState(false);

  const branch = file[kind];
  const scale = file.params.scale || 400;
  const last = branch.history[branch.history.length - 1]?.ratings ?? {};
  const prev = branch.history[branch.history.length - 2]?.ratings ?? {};
  const classes = useMemo(() => branch.ratings.map((row) => row.team), [branch]);

  const eloA = last[predA] ?? file.params.init;
  const eloB = last[predB] ?? file.params.init;
  const pctA = expectedScore(eloA, eloB, scale);

  const params = file.params;

  return (
    <div className="space-y-10">
      <Card className="max-w-3xl text-sm leading-7 text-berkeley/75">
        <p>
          Every class starts at <span className="font-mono text-berkeley">{params.init}</span>. After each rubber
          with a winner, rating moves by K × (actual − expected). Expected chance is{" "}
          <span className="font-mono text-[0.8rem]">1 / (1 + 10^((opp − own) / {params.scale}))</span>
          . K is <span className="font-mono text-berkeley">{params.k}</span>, so a coin-flip rubber is about{" "}
          {params.k / 2} points.
        </p>
        <p className="mt-3">
          Margin Elo uses the same expected score, then scales the update by{" "}
          <span className="font-mono text-[0.8rem]">
            ln(1 + min(point gap, {params.margin_cap})) / ln(1 + {params.ref_margin})
          </span>
          . An 11–3 (gap 8) counts as a full update; a 12–10 counts less; a blowout above{" "}
          {params.margin_cap} rally points is capped. Unplayed or winner-only rubbers skip the margin term.
          The path walks group periods in order, then the knockout.
        </p>
      </Card>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["plain", "Plain Elo"],
            ["margin", "Margin Elo"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setKind(key);
              setRevealed(false);
            }}
            className={`label-ui rounded-full px-3 py-1.5 text-[0.7rem] ${
              kind === key ? "border-2 border-gold bg-gold/20 text-berkeley" : "border border-black/10 bg-white text-berkeley/80"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        <section>
          <h2 className="label-ui mb-4 flex items-center gap-3 text-[0.75rem] text-berkeley/50">
            Current board
            <span className="h-px flex-1 bg-berkeley/15" />
          </h2>
          <div className="space-y-2">
            {branch.ratings.map((row, index) => {
              const rec = records[row.team];
              const delta = row.team in last && row.team in prev ? last[row.team] - prev[row.team] : null;
              const active = focus === row.team;
              return (
                <button
                  key={row.team}
                  type="button"
                  onClick={() => setFocus((current) => (current === row.team ? null : row.team))}
                  className={`flex w-full items-center gap-4 rounded-lg border bg-white px-4 py-3 text-left ${
                    active ? "border-berkeley bg-gold/15" : index === 0 ? "border-gold" : "border-berkeley/10"
                  } hover:border-berkeley/30`}
                >
                  <span className={`w-8 font-mono text-sm font-bold ${index === 0 ? "text-gold-dark" : "text-berkeley/35"}`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link
                      href={classHref(row.team)}
                      className="font-heading text-lg hover:text-gold-dark"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {row.team}
                    </Link>
                    <span className="ml-2 font-mono text-[10px] text-berkeley/40">
                      {row.games} GP · {rec?.wins ?? 0}–{rec?.losses ?? 0}
                    </span>
                  </span>
                  <span className="font-mono text-xl font-bold tabular-nums">
                    {Math.round(row.rating)}
                    {delta !== null ? (
                      <span className={`ml-2 text-xs ${delta >= 0 ? "text-emerald-700" : "text-gold-dark"}`}>
                        {delta >= 0 ? `+${Math.round(delta)}` : Math.round(delta)}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="label-ui mb-4 flex items-center gap-3 text-[0.75rem] text-berkeley/50">
            Rating path
            <span className="h-px flex-1 bg-berkeley/15" />
          </h2>
          <Card className="aspect-square w-full p-3">
            <Chart history={branch.history} focus={focus} />
          </Card>
        </section>
      </div>

      <section>
        <h2 className="label-ui mb-4 flex items-center gap-3 text-[0.75rem] text-berkeley/50">
          Matchup
          <span className="h-px flex-1 bg-berkeley/15" />
        </h2>
        <Card>
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <label className="text-sm">
              <span className="label-ui text-[0.65rem] text-berkeley/45">Class one</span>
              <select
                className="mt-1 w-full rounded-lg border border-berkeley/15 px-3 py-2"
                value={predA}
                onChange={(e) => {
                  setPredA(e.target.value);
                  setRevealed(false);
                }}
              >
                {classes.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
            <p className="label-ui pb-3 text-center text-[0.7rem] text-berkeley/35">VS</p>
            <label className="text-sm">
              <span className="label-ui text-[0.65rem] text-berkeley/45">Class two</span>
              <select
                className="mt-1 w-full rounded-lg border border-berkeley/15 px-3 py-2"
                value={predB}
                onChange={(e) => {
                  setPredB(e.target.value);
                  setRevealed(false);
                }}
              >
                {classes.map((code) => (
                  <option key={`b-${code}`} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {predA && predB && predA !== predB ? (
            <>
              <PredictButton disabled={revealed} onClick={() => setRevealed(true)} />
              {revealed ? (
                <EloOutcome
                  nameA={predA}
                  nameB={predB}
                  eloA={Math.round(eloA)}
                  eloB={Math.round(eloB)}
                  pctA={pctA}
                  pctB={1 - pctA}
                  comment={predictionTake({ nameA: predA, nameB: predB, pctA })}
                />
              ) : (
                <p className="mt-3 text-sm text-berkeley/50">Pick two classes, then hit Predict.</p>
              )}
            </>
          ) : (
            <p className="mt-4 text-sm text-berkeley/50">Pick two different classes.</p>
          )}
        </Card>
      </section>
    </div>
  );
}
