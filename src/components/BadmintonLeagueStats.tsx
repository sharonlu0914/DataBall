"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/Ui";
import type {
  ClassStanding,
  DualCell,
  HeatCell,
  HighlightMatch,
  LeagueStats,
  LuckRow,
  ReverseRow,
  Scope,
  ScopeStats,
  ScoringRow,
} from "@/lib/badminton-league-stats";

const TABS = [
  { id: "table", label: "Table" },
  { id: "matrix", label: "Matrix" },
  { id: "events", label: "Events" },
  { id: "moments", label: "Moments" },
  { id: "scoring", label: "Scoring & luck" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function signed(value: number) {
  if (value > 0) return `+${value}`;
  return String(value);
}

function classHref(classId: string) {
  return `/classes/${classId.toLowerCase()}`;
}

function detailsHref(pairingKey: string | null) {
  if (!pairingKey) return "/sports/badminton/details";
  return `/sports/badminton/details#${encodeURIComponent(pairingKey)}`;
}

function DataNote({ stats }: { stats: ScopeStats }) {
  return (
    <p className="mt-4 text-xs leading-5 text-berkeley/45">
      Based on {stats.scoredMatchCount} matches with game scores. {stats.winnerOnlyMatchCount} more have a
      winner but no scores, so they are left out of game and point totals.
    </p>
  );
}

function StandingsTable({ rows, empty }: { rows: ClassStanding[]; empty: string }) {
  if (!rows.length) {
    return <p className="text-sm text-berkeley/50">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead className="border-b border-black/10 bg-berkeley text-paper">
          <tr>
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Class</th>
            <th className="px-3 py-2">Dual</th>
            <th className="px-3 py-2">Events</th>
            <th className="px-3 py-2">Games</th>
            <th className="px-3 py-2">Points</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.classId} className="border-b border-black/5">
              <td className="px-3 py-2 tabular-nums">{index + 1}</td>
              <td className="px-3 py-2 font-medium">
                <Link href={classHref(row.classId)} className="hover:text-gold-dark">
                  {row.classId}
                </Link>
                {row.dualUnfinished ? (
                  <span className="ml-2 text-[0.7rem] font-normal text-berkeley/40">
                    {row.dualUnfinished} not decided
                  </span>
                ) : null}
              </td>
              <td className="px-3 py-2 tabular-nums">
                {row.dualWins}–{row.dualLosses}
              </td>
              <td className="px-3 py-2 tabular-nums">
                {row.eventWins}–{row.eventLosses}
              </td>
              <td className="px-3 py-2 tabular-nums">{signed(row.gameDiff)}</td>
              <td className="px-3 py-2 tabular-nums">{signed(row.pointDiff)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MatrixGrid({ matrix, classes }: { matrix: DualCell[][]; classes: string[] }) {
  if (!matrix.length) {
    return <p className="text-sm text-berkeley/50">No data yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-center text-xs sm:text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 bg-white px-2 py-2 text-left font-medium text-berkeley/45"> </th>
            {classes.map((id) => (
              <th key={id} className="px-2 py-2 font-medium">
                {id}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, rowIndex) => (
            <tr key={classes[rowIndex]}>
              <th className="sticky left-0 bg-white px-2 py-2 text-left font-medium">{classes[rowIndex]}</th>
              {row.map((cell) => {
                if (cell.self === cell.opponent) {
                  return <td key={cell.opponent} className="bg-berkeley/10 px-2 py-3" />;
                }
                if (!cell.played) {
                  return <td key={cell.opponent} className="px-2 py-3 text-berkeley/20" />;
                }
                const win = cell.wins > cell.losses;
                const loss = cell.losses > cell.wins;
                const label = `${cell.wins}:${cell.losses}`;
                const body = (
                  <span className="block min-h-8 min-w-10 px-1 py-2 tabular-nums">
                    {label}
                    {cell.unfinished ? (
                      <span className="block text-[0.6rem] text-berkeley/40">Not decided</span>
                    ) : null}
                  </span>
                );
                return (
                  <td
                    key={cell.opponent}
                    className={
                      win ? "bg-gold/25" : loss ? "bg-berkeley/15" : "bg-paper"
                    }
                  >
                    {cell.pairingKey ? (
                      <a href={detailsHref(cell.pairingKey)} className="block hover:bg-gold/40">
                        {body}
                      </a>
                    ) : (
                      body
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function heatFill(rate: number | null, played: number) {
  if (!played || rate == null) return "rgba(0, 50, 98, 0.06)";
  const t = Math.max(0, Math.min(1, rate));
  return `rgba(253, 181, 21, ${0.12 + t * 0.72})`;
}

function EventHeatmap({
  cells,
  classes,
  events,
}: {
  cells: HeatCell[];
  classes: string[];
  events: LeagueStats["events"];
}) {
  if (!cells.length) {
    return <p className="text-sm text-berkeley/50">No data yet.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-center text-xs sm:text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 bg-white px-2 py-2 text-left font-medium">Class</th>
            {events.map((event) => (
              <th key={event.key} className="px-2 py-2 font-medium">
                {event.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classes.map((classId) => (
            <tr key={classId}>
              <th className="sticky left-0 bg-white px-2 py-2 text-left font-medium">
                <Link href={classHref(classId)} className="hover:text-gold-dark">
                  {classId}
                </Link>
              </th>
              {events.map((event) => {
                const cell = cells.find((row) => row.classId === classId && row.event === event.key);
                const played = cell?.played ?? 0;
                const wins = cell?.wins ?? 0;
                return (
                  <td
                    key={event.key}
                    className="px-2 py-3 tabular-nums"
                    style={{ backgroundColor: heatFill(cell?.rate ?? null, played) }}
                  >
                    {played ? `${wins}/${played}` : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function pairingFromHighlight(row: HighlightMatch) {
  if (!row.stage) return null;
  return `${row.stage}|${row.group ?? ""}|${row.teamA}|${row.teamB}`;
}

function HighlightList({ rows, empty }: { rows: HighlightMatch[]; empty: string }) {
  if (!rows.length) {
    return <p className="text-sm text-berkeley/50">{empty}</p>;
  }
  return (
    <ul className="space-y-4">
      {rows.map((row) => {
        const href = detailsHref(pairingFromHighlight(row));
        const games = row.games.map((game) => `${game.a}–${game.b}`).join("  ·  ");
        return (
          <li key={row.id}>
            <a href={href} className="block hover:text-gold-dark">
              <p className="text-sm font-medium">
                {row.teamA} vs {row.teamB}
                <span className="ml-2 font-normal text-berkeley/50">{row.eventLabel}</span>
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-berkeley/70">{games || "No data yet."}</p>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function ReverseTable({ rows }: { rows: ReverseRow[] }) {
  const used = rows.filter((row) => row.success || row.suffered);
  if (!used.length) return null;
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[18rem] text-left text-sm">
        <thead className="border-b border-black/10 text-berkeley/45">
          <tr>
            <th className="py-2 pr-3">Class</th>
            <th className="py-2 pr-3">Comebacks</th>
            <th className="py-2">Blown leads</th>
          </tr>
        </thead>
        <tbody>
          {used.map((row) => (
            <tr key={row.classId} className="border-b border-black/5">
              <td className="py-2 pr-3">{row.classId}</td>
              <td className="py-2 pr-3 tabular-nums">{row.success}</td>
              <td className="py-2 tabular-nums">{row.suffered}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScoringBars({ rows }: { rows: ScoringRow[] }) {
  const max = Math.max(1, ...rows.map((row) => Math.max(row.pointsFor, row.pointsAgainst)));
  if (!rows.some((row) => row.gamesPlayed)) {
    return <p className="text-sm text-berkeley/50">No data yet.</p>;
  }
  return (
    <div className="space-y-4">
      {rows.map((row) => (
        <div key={row.classId}>
          <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
            <Link href={classHref(row.classId)} className="font-medium hover:text-gold-dark">
              {row.classId}
            </Link>
            <span className="tabular-nums text-berkeley/55">
              {row.pointsFor}–{row.pointsAgainst} ({signed(row.net)})
              {row.avgFor != null ? ` · ${row.avgFor}/${row.avgAgainst} per game` : ""}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-3 overflow-hidden rounded-sm bg-berkeley/10">
              <div className="h-full rounded-sm bg-berkeley" style={{ width: `${(row.pointsFor / max) * 100}%` }} />
            </div>
            <div className="h-3 overflow-hidden rounded-sm bg-gold/15">
              <div className="h-full rounded-sm bg-gold" style={{ width: `${(row.pointsAgainst / max) * 100}%` }} />
            </div>
          </div>
        </div>
      ))}
      <p className="text-xs text-berkeley/40">Left: points for. Right: points against.</p>
    </div>
  );
}

function LuckBars({ rows }: { rows: LuckRow[] }) {
  const max = Math.max(1, ...rows.map((row) => Math.max(row.actualWins, row.expectedWins ?? 0)));
  if (!rows.some((row) => row.scoredMatches)) {
    return <p className="text-sm text-berkeley/50">No data yet.</p>;
  }
  return (
    <div className="space-y-4">
      {rows.map((row) => (
        <div key={row.classId} className="grid gap-2 sm:grid-cols-[7rem_1fr_auto] sm:items-center">
          <Link href={classHref(row.classId)} className="text-sm font-medium hover:text-gold-dark">
            {row.classId}
          </Link>
          <div className="space-y-1">
            <div className="h-2.5 overflow-hidden rounded-sm bg-berkeley/10">
              <div className="h-full rounded-sm bg-berkeley" style={{ width: `${(row.actualWins / max) * 100}%` }} />
            </div>
            <div className="h-2.5 overflow-hidden rounded-sm bg-gold/15">
              <div
                className="h-full rounded-sm bg-gold"
                style={{ width: `${((row.expectedWins ?? 0) / max) * 100}%` }}
              />
            </div>
          </div>
          <p className={`text-sm tabular-nums ${row.luck == null ? "text-berkeley/40" : row.luck >= 0 ? "text-gold-dark" : "text-berkeley/60"}`}>
            {row.luck == null ? "—" : signed(row.luck)}
          </p>
        </div>
      ))}
      <p className="text-xs text-berkeley/40">Navy: actual wins. Gold: expected wins. Number is luck.</p>
    </div>
  );
}

export function BadmintonLeagueStats({ stats }: { stats: LeagueStats }) {
  const [scope, setScope] = useState<Scope>("group");
  const [tab, setTab] = useState<TabId>("table");
  const current = scope === "group" ? stats.group : stats.all;

  return (
    <div className="relative space-y-5">
      {current.uncertainMatchCount > 0 ? (
        <p className="absolute right-0 top-0 text-right text-[0.7rem] text-gold-dark">
          Includes {current.uncertainMatchCount} unconfirmed
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`label-ui rounded-full px-3 py-1.5 text-[0.7rem] ${
            scope === "group" ? "bg-berkeley text-gold" : "border border-berkeley/15 bg-white"
          }`}
          onClick={() => setScope("group")}
        >
          Group stage
        </button>
        <button
          type="button"
          className={`label-ui rounded-full px-3 py-1.5 text-[0.7rem] ${
            scope === "all" ? "bg-berkeley text-gold" : "border border-berkeley/15 bg-white"
          }`}
          onClick={() => setScope("all")}
        >
          All matches
        </button>
      </div>

      <div className="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`label-ui shrink-0 rounded-full px-3 py-1.5 text-[0.7rem] ${
              tab === item.id ? "border-2 border-gold bg-gold/20" : "border border-black/10 bg-white"
            }`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "table" ? (
        <div className="space-y-4">
          {scope === "group" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <h2 className="mb-3 text-xl">Group A</h2>
                <StandingsTable rows={current.standingsByGroup.A} empty="No data yet." />
              </Card>
              <Card>
                <h2 className="mb-3 text-xl">Group B</h2>
                <StandingsTable rows={current.standingsByGroup.B} empty="No data yet." />
              </Card>
            </div>
          ) : (
            <Card>
              <h2 className="mb-3 text-xl">Class table</h2>
              <StandingsTable rows={current.standings} empty="No data yet." />
            </Card>
          )}
          <p className="text-xs text-berkeley/45">
            Game and point differentials use scored matches only. Dual W–L skips meets that are not decided
            yet — leftover rubbers could still change who won 3–2.
          </p>
          <DataNote stats={current} />
        </div>
      ) : null}

      {tab === "matrix" ? (
        <Card>
          <h2 className="mb-1 text-xl">Head-to-head</h2>
          <p className="mb-4 text-sm text-berkeley/55">Rows are you; the score is event wins from that class’s side.</p>
          <MatrixGrid matrix={current.matrix} classes={stats.classes} />
          <DataNote stats={current} />
        </Card>
      ) : null}

      {tab === "events" ? (
        <Card>
          <h2 className="mb-1 text-xl">Event strength</h2>
          <p className="mb-4 text-sm text-berkeley/55">Wins over matches played. Darker gold means a higher win rate.</p>
          <EventHeatmap cells={current.heatmap} classes={stats.classes} events={stats.events} />
          <p className="mt-4 text-xs text-berkeley/45">Each cell is a small sample. Treat it as a sketch, not a ranking.</p>
          <DataNote stats={current} />
        </Card>
      ) : null}

      {tab === "moments" ? (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 text-xl">Closest</h2>
              <HighlightList rows={current.closest} empty="No data yet." />
            </Card>
            <Card>
              <h2 className="mb-3 text-xl">Most lopsided</h2>
              <HighlightList rows={current.blowouts} empty="No data yet." />
            </Card>
          </div>
          <Card>
            <h2 className="mb-3 text-xl">Comebacks</h2>
            <HighlightList rows={current.reversals} empty="No comebacks yet." />
            {current.reversals.length ? <ReverseTable rows={current.reverseByClass} /> : null}
          </Card>
          <DataNote stats={current} />
        </div>
      ) : null}

      {tab === "scoring" ? (
        <div className="space-y-4">
          <Card>
            <h2 className="mb-1 text-xl">Points for and against</h2>
            <p className="mb-4 text-sm text-berkeley/55">Navy is points scored. Gold is points allowed. Only scored matches.</p>
            <ScoringBars rows={current.scoring} />
          </Card>
          <Card>
            <h2 className="mb-1 text-xl">Luck</h2>
            <p className="mb-4 text-sm text-berkeley/55">
              Expected wins from point share (k = {stats.luckK}) versus actual rubber wins. Positive luck means more
              wins than the scorelines suggest.
            </p>
            <LuckBars rows={current.luck} />
            <p className="mt-4 text-xs text-berkeley/45">Rough estimate. The sample is small — for reference only.</p>
          </Card>
          <DataNote stats={current} />
        </div>
      ) : null}
    </div>
  );
}
