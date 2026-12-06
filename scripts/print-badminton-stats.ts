import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { computeLeagueStats } from "../src/lib/badminton-league-stats.ts";

const root = path.join(import.meta.dirname, "..");
const matches = JSON.parse(readFileSync(path.join(root, "data/badminton-matches.json"), "utf8"));
const stats = computeLeagueStats(matches);
const out = path.join(root, "data/stats_debug.json");
writeFileSync(out, JSON.stringify(stats, null, 2));

const g = stats.group;
const a = stats.all;
console.log(
  JSON.stringify(
    {
      wrote: "data/stats_debug.json",
      luckK: stats.luckK,
      group: {
        scored: g.scoredMatchCount,
        winnerOnly: g.winnerOnlyMatchCount,
        uncertain: g.uncertainMatchCount,
        standingsA: g.standingsByGroup.A.map((row) => ({
          class: row.classId,
          dual: `${row.dualWins}-${row.dualLosses}`,
          events: `${row.eventWins}-${row.eventLosses}`,
          games: row.gameDiff,
          points: row.pointDiff,
        })),
        standingsB: g.standingsByGroup.B.map((row) => ({
          class: row.classId,
          dual: `${row.dualWins}-${row.dualLosses}`,
          events: `${row.eventWins}-${row.eventLosses}`,
          games: row.gameDiff,
          points: row.pointDiff,
        })),
      },
      all: {
        scored: a.scoredMatchCount,
        winnerOnly: a.winnerOnlyMatchCount,
        reversals: a.reversals.length,
        luck: a.luck.map((row) => ({ class: row.classId, luck: row.luck, actual: row.actualWins, expected: row.expectedWins })),
      },
    },
    null,
    2,
  ),
);
