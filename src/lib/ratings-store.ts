import { readJsonFile } from "@/lib/json-store";
import { allBadmintonLeagueMatches } from "@/lib/badminton-matches";
import type { RankingRow } from "@/lib/types";

export type ClassRatingRow = { team: string; rating: number; games: number };
export type RatingSnapshot = { round: string; label: string; ratings: Record<string, number> };
export type RatingBranch = {
  ratings: ClassRatingRow[];
  history: RatingSnapshot[];
  metrics: { n: number; accuracy: number; hits: number; p50: number; brier: number; log_loss: number };
};
export type RatingsFile = {
  params: { k: number; scale: number; init: number; ref_margin: number; margin_cap: number };
  plain: RatingBranch;
  margin: RatingBranch;
  note?: string;
};

export type RubberRecord = {
  team: string;
  wins: number;
  losses: number;
  pointsFor: number;
  pointsAgainst: number;
};

export function classTeamId(code: string) {
  return `bd-${code.trim().toLowerCase()}`;
}

export function readClassRatings(): RatingsFile | null {
  const file = readJsonFile<RatingsFile | null>("data/ratings.json", null);
  if (!file?.plain?.ratings?.length) return null;
  return file;
}

export function rubberRecords(): Record<string, RubberRecord> {
  const map: Record<string, RubberRecord> = {};
  function slot(team: string) {
    if (!map[team]) map[team] = { team, wins: 0, losses: 0, pointsFor: 0, pointsAgainst: 0 };
    return map[team];
  }
  for (const match of allBadmintonLeagueMatches()) {
    if (!match.winner) continue;
    const a = slot(match.teamA);
    const b = slot(match.teamB);
    if (match.winner === match.teamA) {
      a.wins += 1;
      b.losses += 1;
    } else {
      b.wins += 1;
      a.losses += 1;
    }
    for (const game of match.games) {
      a.pointsFor += game.a;
      a.pointsAgainst += game.b;
      b.pointsFor += game.b;
      b.pointsAgainst += game.a;
    }
  }
  return map;
}

export function badmintonRanking(kind: "plain" | "margin" = "plain"): RankingRow[] {
  const file = readClassRatings();
  if (!file) return [];
  const records = rubberRecords();
  return file[kind].ratings.map((row) => {
    const rec = records[row.team];
    return {
      teamId: classTeamId(row.team),
      wins: rec?.wins ?? 0,
      losses: rec?.losses ?? 0,
      pointsFor: rec?.pointsFor ?? 0,
      pointsAgainst: rec?.pointsAgainst ?? 0,
      elo: Math.round(row.rating),
    };
  });
}
