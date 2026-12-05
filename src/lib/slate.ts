import { allMatches, getTeam, teamsForSport } from "@/lib/league-store";
import { eloGamesFor, eloParamsFor } from "@/lib/elo-store";
import { computeElo, expectedScore, h2hNote, predictionTake, winProbability } from "@/lib/elo";
import { classTeamId, readClassRatings } from "@/lib/ratings-store";
import { SPORTS, type HomeMatchCard, type Match, type Sport } from "@/lib/types";

function ratings() {
  const map = {} as Record<Sport, { elo: Record<string, number>; c: number; scale?: number }>;
  const classFile = readClassRatings();
  for (const sport of SPORTS) {
    if (sport === "badminton" && classFile) {
      const elo: Record<string, number> = {};
      for (const row of classFile.plain.ratings) elo[classTeamId(row.team)] = row.rating;
      map[sport] = { elo, c: eloParamsFor(sport).c, scale: classFile.params.scale };
      continue;
    }
    map[sport] = {
      elo: computeElo(eloGamesFor(sport), eloParamsFor(sport), teamsForSport(sport)).elo,
      c: eloParamsFor(sport).c,
    };
  }
  return map;
}

function toCard(match: Match, pack: ReturnType<typeof ratings>): HomeMatchCard {
  const a = getTeam(match.teamAId);
  const b = getTeam(match.teamBId);
  const { elo, c, scale } = pack[match.sport];
  const fallback = match.sport === "badminton" ? 1500 : 1000;
  const eloA = elo[match.teamAId] ?? fallback;
  const eloB = elo[match.teamBId] ?? fallback;
  const pctA = scale ? expectedScore(eloA, eloB, scale) : winProbability(eloA, eloB, c);
  const nameA = a?.name ?? "TBD";
  const nameB = b?.name ?? "TBD";
  return {
    id: match.id,
    sport: match.sport,
    round: match.round,
    date: match.date,
    teamAId: match.teamAId,
    teamBId: match.teamBId,
    teamAName: nameA,
    teamBName: nameB,
    classAId: a?.classId,
    classBId: b?.classId,
    scoreA: match.scoreA,
    scoreB: match.scoreB,
    pctA,
    pctB: 1 - pctA,
    eloA: Math.round(eloA),
    eloB: Math.round(eloB),
    comment: predictionTake({
      nameA,
      nameB,
      pctA,
      h2h: h2hNote(match.teamAId, match.teamBId, eloGamesFor(match.sport), nameA, nameB),
      scoreA: match.scoreA,
      scoreB: match.scoreB,
    }),
  };
}

export function homeMatchCards() {
  const pack = ratings();
  return allMatches().map((match) => toCard(match, pack));
}

export function homeSlate() {
  const cards = homeMatchCards();
  const today = new Date().toISOString().slice(0, 10);
  const todayGames = cards.filter((m) => m.date === today);
  if (todayGames.length) {
    return { heading: "Today's games", date: today, games: todayGames };
  }
  const upcoming = cards.filter((m) => m.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  if (upcoming.length) {
    const date = upcoming[0].date;
    return { heading: "Next games", date, games: cards.filter((m) => m.date === date) };
  }
  return { heading: "Today's games", date: today, games: [] as HomeMatchCard[] };
}

export function homeMatchLabels() {
  return homeMatchCards().map((match) => ({
    id: match.id,
    label: `${match.sport} · ${match.teamAName} vs ${match.teamBName} (${match.date})`,
  }));
}
