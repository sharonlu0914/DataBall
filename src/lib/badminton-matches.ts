import { readJsonFile } from "@/lib/json-store";
import { BADMINTON_EVENTS, type BadmintonEventKey } from "@/lib/types";

export type BadmintonLeagueMatch = {
  id: string;
  stage: "group" | "semifinal" | "final";
  group: "A" | "B" | null;
  period: number | null;
  teamA: string;
  teamB: string;
  event: BadmintonEventKey;
  eventLabel?: string;
  games: { a: number; b: number }[];
  gamesWonA: number;
  gamesWonB: number;
  winner: string | null;
  playersA: string[];
  playersB: string[];
  note: string;
  uncertain: boolean;
};

export type BadmintonPairing = {
  key: string;
  stage: BadmintonLeagueMatch["stage"];
  group: "A" | "B" | null;
  teamA: string;
  teamB: string;
  events: BadmintonLeagueMatch[];
  winsA: number;
  winsB: number;
  complete: boolean;
};

export function allBadmintonLeagueMatches() {
  return readJsonFile<BadmintonLeagueMatch[]>("data/badminton-matches.json", []);
}

export function eventTitle(match: BadmintonLeagueMatch) {
  return match.eventLabel || BADMINTON_EVENTS.find((row) => row.key === match.event)?.full || match.event;
}

export function playerLine(names: string[]) {
  const filled = names.map((name) => name.trim()).filter(Boolean);
  return filled.length ? filled.join(", ") : "To be filled";
}

function pairingKey(match: BadmintonLeagueMatch) {
  return `${match.stage}|${match.group ?? ""}|${match.teamA}|${match.teamB}`;
}

export function badmintonPairings(matches = allBadmintonLeagueMatches()): BadmintonPairing[] {
  const buckets = new Map<string, BadmintonLeagueMatch[]>();
  for (const match of matches) {
    const key = pairingKey(match);
    const list = buckets.get(key) ?? [];
    list.push(match);
    buckets.set(key, list);
  }
  const stageRank = { group: 0, semifinal: 1, final: 2 };
  return [...buckets.entries()]
    .map(([key, events]) => {
      const sample = events[0];
      const ordered = BADMINTON_EVENTS.map((event) => events.find((row) => row.event === event.key)).filter(
        (row): row is BadmintonLeagueMatch => Boolean(row),
      );
      const winsA = ordered.filter((row) => row.winner === sample.teamA).length;
      const winsB = ordered.filter((row) => row.winner === sample.teamB).length;
      const complete = ordered.every((row) => Boolean(row.winner));
      return {
        key,
        stage: sample.stage,
        group: sample.group,
        teamA: sample.teamA,
        teamB: sample.teamB,
        events: ordered,
        winsA,
        winsB,
        complete,
      };
    })
    .sort(
      (a, b) =>
        stageRank[a.stage] - stageRank[b.stage] ||
        String(a.group ?? "").localeCompare(String(b.group ?? "")) ||
        a.teamA.localeCompare(b.teamA) ||
        a.teamB.localeCompare(b.teamB),
    );
}
