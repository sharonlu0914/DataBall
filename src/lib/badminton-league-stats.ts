/** League stats from rubber-level badminton matches. Page code should only render this object. */

export const LUCK_K = 6;

export const CLASSES = ["G10C1", "G11C1", "G12C1", "G10C2", "G11C2", "G12C2"] as const;

export const EVENTS = [
  { key: "ms", label: "MS", full: "Men's singles" },
  { key: "ws", label: "WS", full: "Women's singles" },
  { key: "md", label: "MD", full: "Men's doubles" },
  { key: "wd", label: "WD", full: "Women's doubles" },
  { key: "xd", label: "XD", full: "Mixed doubles" },
] as const;

export type EventKey = (typeof EVENTS)[number]["key"];
export type Scope = "group" | "all";
export type StageKey = "group" | "semifinal" | "final";

export type StatsMatch = {
  id: string;
  stage: StageKey | null;
  group: "A" | "B" | null;
  teamA: string;
  teamB: string;
  event: EventKey | null;
  eventLabel: string;
  games: { a: number; b: number }[];
  winner: string | null;
  uncertain: boolean;
};

export type ClassStanding = {
  classId: string;
  dualWins: number;
  dualLosses: number;
  dualUnfinished: number;
  eventWins: number;
  eventLosses: number;
  gameDiff: number;
  pointDiff: number;
  scoredMatches: number;
};

export type DualCell = {
  self: string;
  opponent: string;
  wins: number;
  losses: number;
  played: boolean;
  unfinished: boolean;
  pairingKey: string | null;
};

export type HeatCell = {
  classId: string;
  event: EventKey;
  wins: number;
  played: number;
  rate: number | null;
};

export type HighlightMatch = {
  id: string;
  teamA: string;
  teamB: string;
  event: EventKey | null;
  eventLabel: string;
  stage: StageKey | null;
  group: "A" | "B" | null;
  games: { a: number; b: number }[];
  winner: string | null;
  pointsA: number;
  pointsB: number;
  relativeDiff: number;
  gameCount: number;
  wentThree: boolean;
  extraPoints: boolean;
};

export type ScoringRow = {
  classId: string;
  pointsFor: number;
  pointsAgainst: number;
  net: number;
  gamesPlayed: number;
  avgFor: number | null;
  avgAgainst: number | null;
};

export type LuckRow = {
  classId: string;
  scoredMatches: number;
  actualWins: number;
  expectedRate: number | null;
  expectedWins: number | null;
  luck: number | null;
};

export type ReverseRow = {
  classId: string;
  success: number;
  suffered: number;
};

export type ScopeStats = {
  scope: Scope;
  scoredMatchCount: number;
  winnerOnlyMatchCount: number;
  uncertainMatchCount: number;
  standings: ClassStanding[];
  standingsByGroup: { A: ClassStanding[]; B: ClassStanding[] };
  matrix: DualCell[][];
  heatmap: HeatCell[];
  closest: HighlightMatch[];
  blowouts: HighlightMatch[];
  reversals: HighlightMatch[];
  reverseByClass: ReverseRow[];
  scoring: ScoringRow[];
  luck: LuckRow[];
};

export type LeagueStats = {
  classes: string[];
  events: { key: EventKey; label: string; full: string }[];
  luckK: number;
  group: ScopeStats;
  all: ScopeStats;
};

type LooseMatch = Record<string, unknown>;

function asString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function asNumber(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function stageKey(raw: string): StageKey | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;
  if (text === "group" || text.startsWith("group") || raw.includes("小组")) return "group";
  if (text === "semifinal" || text.includes("semi") || raw.includes("半决")) return "semifinal";
  if (text === "final" || raw.includes("决赛")) return "final";
  return null;
}

function groupKey(raw: string): "A" | "B" | null {
  const text = raw.trim().toUpperCase();
  if (text === "A" || text.endsWith("A")) return "A";
  if (text === "B" || text.endsWith("B")) return "B";
  return null;
}

function eventKey(raw: string): EventKey | null {
  const head = raw.trim().slice(0, 2);
  if (head === "男单") return "ms";
  if (head === "女单") return "ws";
  if (head === "男双") return "md";
  if (head === "女双") return "wd";
  if (head === "混双") return "xd";
  const text = raw.trim().toLowerCase();
  if (text === "ms" || text.startsWith("ms") || text.startsWith("bs") || text.includes("men's singles") || text.includes("mens singles")) {
    return "ms";
  }
  if (text === "ws" || text.startsWith("ws") || text.startsWith("gs") || text.includes("women's singles") || text.includes("womens singles")) {
    return "ws";
  }
  if (text === "md" || text.startsWith("md") || text.includes("men's doubles") || text.includes("mens doubles")) return "md";
  if (text === "wd" || text.startsWith("wd") || text.includes("women's doubles") || text.includes("womens doubles")) return "wd";
  if (text === "xd" || text.startsWith("xd") || text.includes("mixed")) return "xd";
  return null;
}

function eventLabelFor(key: EventKey | null, fallback: string) {
  return EVENTS.find((row) => row.key === key)?.full || fallback || "Event";
}

function parseGames(raw: unknown): { a: number; b: number }[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      if (!row || typeof row !== "object") return null;
      const rec = row as LooseMatch;
      return { a: asNumber(rec.a), b: asNumber(rec.b) };
    })
    .filter((row): row is { a: number; b: number } => Boolean(row));
}

export function normalizeMatch(raw: unknown): StatsMatch | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as LooseMatch;
  const teamA = asString(rec.teamA);
  const teamB = asString(rec.teamB);
  if (!teamA || !teamB) return null;
  const eventRaw = asString(rec.event) || asString(rec.eventLabel);
  const event = eventKey(eventRaw);
  return {
    id: asString(rec.id) || `${teamA}-${teamB}-${eventRaw}`,
    stage: stageKey(asString(rec.stage)),
    group: groupKey(asString(rec.group)),
    teamA,
    teamB,
    event,
    eventLabel: eventLabelFor(event, asString(rec.eventLabel) || eventRaw),
    games: parseGames(rec.games),
    winner: asString(rec.winner) || null,
    uncertain: Boolean(rec.uncertain),
  };
}

function hasScore(match: StatsMatch) {
  return match.games.length > 0;
}

function hasWinner(match: StatsMatch) {
  return Boolean(match.winner);
}

function pointsFor(match: StatsMatch, team: string) {
  if (team === match.teamA) return match.games.reduce((total, game) => total + game.a, 0);
  if (team === match.teamB) return match.games.reduce((total, game) => total + game.b, 0);
  return 0;
}

function gamesWonBy(match: StatsMatch, team: string) {
  return match.games.filter((game) => {
    if (team === match.teamA) return game.a > game.b;
    if (team === match.teamB) return game.b > game.a;
    return false;
  }).length;
}

function emptyStanding(classId: string): ClassStanding {
  return {
    classId,
    dualWins: 0,
    dualLosses: 0,
    dualUnfinished: 0,
    eventWins: 0,
    eventLosses: 0,
    gameDiff: 0,
    pointDiff: 0,
    scoredMatches: 0,
  };
}

function sortStandings(rows: ClassStanding[]) {
  return [...rows].sort(
    (a, b) =>
      b.dualWins - a.dualWins ||
      b.eventWins - a.eventWins ||
      b.gameDiff - a.gameDiff ||
      b.pointDiff - a.pointDiff ||
      a.classId.localeCompare(b.classId),
  );
}

function dualKey(match: StatsMatch) {
  const teams = [match.teamA, match.teamB].sort();
  return `${match.stage ?? ""}|${match.group ?? ""}|${teams[0]}|${teams[1]}`;
}

function pairingKey(match: StatsMatch) {
  return `${match.stage ?? ""}|${match.group ?? ""}|${match.teamA}|${match.teamB}`;
}

function classGroup(matches: StatsMatch[], classId: string): "A" | "B" | null {
  return matches.find((row) => row.group && (row.teamA === classId || row.teamB === classId))?.group ?? null;
}

function relativeDiff(pointsA: number, pointsB: number) {
  const total = pointsA + pointsB;
  if (total <= 0) return 0;
  return Math.abs(pointsA - pointsB) / total;
}

function toHighlight(match: StatsMatch): HighlightMatch {
  const pointsA = pointsFor(match, match.teamA);
  const pointsB = pointsFor(match, match.teamB);
  return {
    id: match.id,
    teamA: match.teamA,
    teamB: match.teamB,
    event: match.event,
    eventLabel: match.eventLabel,
    stage: match.stage,
    group: match.group,
    games: match.games,
    winner: match.winner,
    pointsA,
    pointsB,
    relativeDiff: relativeDiff(pointsA, pointsB),
    gameCount: match.games.length,
    wentThree: match.games.length >= 3,
    extraPoints: match.games.some((game) => Math.max(game.a, game.b) > 11),
  };
}

function isReversal(match: StatsMatch) {
  if (!hasScore(match) || !hasWinner(match) || match.games.length !== 3) return false;
  const first = match.games[0];
  if (match.winner === match.teamA) return first.a < first.b;
  if (match.winner === match.teamB) return first.b < first.a;
  return false;
}

function computeScope(matches: StatsMatch[], scope: Scope): ScopeStats {
  const scored = matches.filter(hasScore);
  const winnerOnly = matches.filter((row) => hasWinner(row) && !hasScore(row));
  const byClass = new Map(CLASSES.map((id) => [id, emptyStanding(id)]));

  for (const match of matches) {
    if (!hasWinner(match)) continue;
    const win = byClass.get(match.winner as (typeof CLASSES)[number]);
    const loseId = match.winner === match.teamA ? match.teamB : match.winner === match.teamB ? match.teamA : "";
    const lose = byClass.get(loseId as (typeof CLASSES)[number]);
    if (win) win.eventWins += 1;
    if (lose) lose.eventLosses += 1;
  }

  for (const match of scored) {
    for (const team of [match.teamA, match.teamB]) {
      const row = byClass.get(team as (typeof CLASSES)[number]);
      if (!row) continue;
      row.scoredMatches += 1;
      row.gameDiff += gamesWonBy(match, team) - gamesWonBy(match, team === match.teamA ? match.teamB : match.teamA);
      row.pointDiff += pointsFor(match, team) - pointsFor(match, team === match.teamA ? match.teamB : match.teamA);
    }
  }

  const duals = new Map<string, StatsMatch[]>();
  for (const match of matches) {
    const key = dualKey(match);
    const list = duals.get(key) ?? [];
    list.push(match);
    duals.set(key, list);
  }

  type DualResult = {
    key: string;
    pairingKey: string;
    a: string;
    b: string;
    winsA: number;
    winsB: number;
    unfinished: boolean;
  };
  const dualResults: DualResult[] = [];

  for (const [key, list] of duals) {
    const sample = list[0];
    const teams = [sample.teamA, sample.teamB].sort();
    const a = teams[0];
    const b = teams[1];
    const winsA = list.filter((row) => row.winner === a).length;
    const winsB = list.filter((row) => row.winner === b).length;
    const remaining = list.filter((row) => !hasWinner(row)).length;
    const unfinished = !(winsA > winsB + remaining || winsB > winsA + remaining);
    dualResults.push({
      key,
      pairingKey: pairingKey(sample),
      a,
      b,
      winsA,
      winsB,
      unfinished,
    });
    if (unfinished) {
      const rowA = byClass.get(a as (typeof CLASSES)[number]);
      const rowB = byClass.get(b as (typeof CLASSES)[number]);
      if (rowA) rowA.dualUnfinished += 1;
      if (rowB) rowB.dualUnfinished += 1;
      continue;
    }
    if (winsA === winsB) continue;
    const winner = winsA > winsB ? a : b;
    const loser = winner === a ? b : a;
    const winRow = byClass.get(winner as (typeof CLASSES)[number]);
    const loseRow = byClass.get(loser as (typeof CLASSES)[number]);
    if (winRow) winRow.dualWins += 1;
    if (loseRow) loseRow.dualLosses += 1;
  }

  const standings = sortStandings([...byClass.values()]);
  const standingsByGroup = {
    A: sortStandings(standings.filter((row) => classGroup(matches, row.classId) === "A")),
    B: sortStandings(standings.filter((row) => classGroup(matches, row.classId) === "B")),
  };

  const h2h = new Map<string, { wins: number; losses: number; unfinished: boolean; pairingKey: string | null }>();
  const addH2h = (self: string, opponent: string, wins: number, losses: number, unfinished: boolean, key: string) => {
    const id = `${self}|${opponent}`;
    const prev = h2h.get(id);
    if (!prev) {
      h2h.set(id, { wins, losses, unfinished, pairingKey: key });
      return;
    }
    h2h.set(id, {
      wins: prev.wins + wins,
      losses: prev.losses + losses,
      unfinished: prev.unfinished || unfinished,
      pairingKey: prev.pairingKey,
    });
  };
  for (const dual of dualResults) {
    addH2h(dual.a, dual.b, dual.winsA, dual.winsB, dual.unfinished, dual.pairingKey);
    addH2h(dual.b, dual.a, dual.winsB, dual.winsA, dual.unfinished, dual.pairingKey);
  }

  const matrix: DualCell[][] = CLASSES.map((self) =>
    CLASSES.map((opponent) => {
      if (self === opponent) {
        return { self, opponent, wins: 0, losses: 0, played: false, unfinished: false, pairingKey: null };
      }
      const cell = h2h.get(`${self}|${opponent}`);
      if (!cell) {
        return { self, opponent, wins: 0, losses: 0, played: false, unfinished: false, pairingKey: null };
      }
      return {
        self,
        opponent,
        wins: cell.wins,
        losses: cell.losses,
        played: true,
        unfinished: cell.unfinished,
        pairingKey: cell.pairingKey,
      };
    }),
  );

  const heatmap: HeatCell[] = [];
  for (const classId of CLASSES) {
    for (const event of EVENTS) {
      const played = matches.filter(
        (row) => row.event === event.key && hasWinner(row) && (row.teamA === classId || row.teamB === classId),
      );
      const wins = played.filter((row) => row.winner === classId).length;
      heatmap.push({
        classId,
        event: event.key,
        wins,
        played: played.length,
        rate: played.length ? wins / played.length : null,
      });
    }
  }

  const scoredHighlights = scored.map(toHighlight);
  const closest = [...scoredHighlights].sort(
    (a, b) =>
      a.relativeDiff - b.relativeDiff ||
      Number(b.wentThree) - Number(a.wentThree) ||
      Number(b.extraPoints) - Number(a.extraPoints) ||
      a.id.localeCompare(b.id),
  ).slice(0, 5);
  const blowouts = [...scoredHighlights]
    .sort((a, b) => b.relativeDiff - a.relativeDiff || a.id.localeCompare(b.id))
    .slice(0, 5);
  const reversals = scored.filter(isReversal).map(toHighlight);

  const reverseByClass: ReverseRow[] = CLASSES.map((classId) => {
    const success = reversals.filter((row) => row.winner === classId).length;
    const suffered = reversals.filter(
      (row) => row.winner && row.winner !== classId && (row.teamA === classId || row.teamB === classId),
    ).length;
    return { classId, success, suffered };
  });

  const scoringMap = new Map<string, { pf: number; pa: number; games: number }>();
  for (const classId of CLASSES) scoringMap.set(classId, { pf: 0, pa: 0, games: 0 });
  for (const match of scored) {
    for (const team of [match.teamA, match.teamB]) {
      const row = scoringMap.get(team);
      if (!row) continue;
      row.pf += pointsFor(match, team);
      row.pa += pointsFor(match, team === match.teamA ? match.teamB : match.teamA);
      row.games += match.games.length;
    }
  }
  const scoring: ScoringRow[] = CLASSES.map((classId) => {
    const row = scoringMap.get(classId) ?? { pf: 0, pa: 0, games: 0 };
    return {
      classId,
      pointsFor: row.pf,
      pointsAgainst: row.pa,
      net: row.pf - row.pa,
      gamesPlayed: row.games,
      avgFor: row.games ? round1(row.pf / row.games) : null,
      avgAgainst: row.games ? round1(row.pa / row.games) : null,
    };
  });

  const luck: LuckRow[] = CLASSES.map((classId) => {
    const classScored = scored.filter((row) => row.teamA === classId || row.teamB === classId);
    const actualWins = classScored.filter((row) => row.winner === classId).length;
    const scoreRow = scoring.find((row) => row.classId === classId);
    const pf = scoreRow?.pointsFor ?? 0;
    const pa = scoreRow?.pointsAgainst ?? 0;
    if (!classScored.length || (pf <= 0 && pa <= 0)) {
      return {
        classId,
        scoredMatches: classScored.length,
        actualWins,
        expectedRate: null,
        expectedWins: null,
        luck: null,
      };
    }
    const expectedRate = pf ** LUCK_K / (pf ** LUCK_K + pa ** LUCK_K);
    const expectedWins = expectedRate * classScored.length;
    return {
      classId,
      scoredMatches: classScored.length,
      actualWins,
      expectedRate: round1(expectedRate * 1000) / 1000,
      expectedWins: round1(expectedWins),
      luck: round1(actualWins - expectedWins),
    };
  });

  return {
    scope,
    scoredMatchCount: scored.length,
    winnerOnlyMatchCount: winnerOnly.length,
    uncertainMatchCount: matches.filter((row) => row.uncertain).length,
    standings,
    standingsByGroup,
    matrix,
    heatmap,
    closest,
    blowouts,
    reversals,
    reverseByClass,
    scoring,
    luck,
  };
}

export function computeLeagueStats(matchesInput: unknown): LeagueStats {
  const list = Array.isArray(matchesInput) ? matchesInput : [];
  const matches = list.map(normalizeMatch).filter((row): row is StatsMatch => Boolean(row));
  const groupMatches = matches.filter((row) => row.stage === "group");
  return {
    classes: [...CLASSES],
    events: EVENTS.map((row) => ({ key: row.key, label: row.label, full: row.full })),
    luckK: LUCK_K,
    group: computeScope(groupMatches, "group"),
    all: computeScope(matches, "all"),
  };
}
