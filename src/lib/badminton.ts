import { BADMINTON_EVENTS, type BadmintonEventKey, type Match, type Team } from "@/lib/types";

export function eventPointsTotal(team: Team) {
  let total = 0;
  let any = false;
  for (const event of BADMINTON_EVENTS) {
    const value = team.eventPoints?.[event.key];
    if (typeof value === "number") {
      total += value;
      any = true;
    }
  }
  return any ? total : null;
}

export function eventValue(team: Team, key: BadmintonEventKey) {
  const value = team.eventPoints?.[key];
  return typeof value === "number" ? value : null;
}

export function badmintonGroupTable(teams: Team[]) {
  const scored = teams.some((team) => eventPointsTotal(team) !== null);
  const rows = [...teams].sort((a, b) => {
    if (!scored) {
      return a.name.localeCompare(b.name);
    }
    return (eventPointsTotal(b) ?? -1) - (eventPointsTotal(a) ?? -1) || a.name.localeCompare(b.name);
  });
  return rows.map((team, index) => ({
    team,
    points: eventPointsTotal(team),
    rank: scored && eventPointsTotal(team) !== null ? index + 1 : null,
  }));
}

export function matchWinnerId(match: Match) {
  if (match.winnerId) return match.winnerId;
  if (match.scoreA === null || match.scoreB === null || match.scoreA === match.scoreB) return undefined;
  return match.scoreA > match.scoreB ? match.teamAId : match.teamBId;
}
