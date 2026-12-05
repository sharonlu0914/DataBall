import { readFileSync, writeFileSync, mkdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const inputPath =
  process.argv[2] ||
  path.join(root, "data", "badminton_league_results.csv");
const outputPath = path.join(root, "data", "badminton-matches.json");

const EVENT_ORDER = ["ms", "ws", "md", "wd", "xd"];
const EVENT_LABEL = {
  ms: "Men's singles",
  ws: "Women's singles",
  md: "Men's doubles",
  wd: "Women's doubles",
  xd: "Mixed doubles",
};

const PERIODS = {
  "G10C1|G11C1": 1,
  "G11C2|G12C2": 1,
  "G10C1|G12C1": 2,
  "G10C2|G12C2": 2,
  "G11C1|G12C1": 3,
  "G10C2|G11C2": 3,
};

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      cell = "";
      if (row.some((value) => value)) rows.push(row);
      row = [];
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell.trim());
    if (row.some((value) => value)) rows.push(row);
  }
  return rows;
}

function eventKey(raw) {
  const value = raw.toLowerCase();
  if (value.includes("混双") || value.includes("xd")) return "xd";
  if (value.includes("女双") || value.includes("wd") || value.includes("gd")) return "wd";
  if (value.includes("男双") || value.includes("md") || value.includes("bd")) return "md";
  if (value.includes("女单") || value.includes("ws") || value.includes("gs")) return "ws";
  if (value.includes("男单") || value.includes("ms") || value.includes("bs")) return "ms";
  return null;
}

function stageKey(raw) {
  if (raw.includes("决赛") && !raw.includes("半")) return "final";
  if (raw.includes("半决赛")) return "semifinal";
  return "group";
}

function pairKey(a, b) {
  return [a, b].sort().join("|");
}

function parseGames(raw) {
  if (!raw) return [];
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [left, right] = part.split(":").map((n) => Number(n.trim()));
      if (!Number.isFinite(left) || !Number.isFinite(right)) return null;
      return { a: left, b: right };
    })
    .filter(Boolean);
}

function won(games) {
  let a = 0;
  let b = 0;
  for (const game of games) {
    if (game.a === game.b) continue;
    if (game.a > game.b) a += 1;
    else b += 1;
  }
  return { gamesWonA: a, gamesWonB: b };
}

function nextId(prefix, counters) {
  counters[prefix] = (counters[prefix] || 0) + 1;
  const n = String(counters[prefix]).padStart(2, "0");
  return `${prefix}-${n}`;
}

const rows = parseCsv(readFileSync(inputPath, "utf8"));
const header = rows[0] || [];
const idx = Object.fromEntries(header.map((name, i) => [name, i]));
const col = (row, name, fallback = "") => row[idx[name] ?? -1] ?? fallback;

const parsed = [];
for (const row of rows.slice(1)) {
  const teamRawA = col(row, "班级A(左)");
  const teamRawB = col(row, "班级B(右)");
  const event = eventKey(col(row, "项目"));
  if (!teamRawA || !teamRawB || !event) continue;

  let teamA = teamRawA;
  let teamB = teamRawB;
  let games = parseGames(col(row, "各局比分(A:B)"));
  if (teamA > teamB) {
    [teamA, teamB] = [teamB, teamA];
    games = games.map((game) => ({ a: game.b, b: game.a }));
  }

  const note = col(row, "备注");
  const winnerRaw = col(row, "胜者");
  const { gamesWonA, gamesWonB } = won(games);
  const stage = stageKey(col(row, "阶段"));
  const groupRaw = col(row, "小组");
  parsed.push({
    stage,
    group: stage === "group" ? groupRaw || null : null,
    period: stage === "group" ? PERIODS[pairKey(teamA, teamB)] ?? null : null,
    teamA,
    teamB,
    event,
    games,
    gamesWonA,
    gamesWonB,
    winner: winnerRaw || null,
    playersA: [],
    playersB: [],
    note,
    uncertain: /待确认|to be confirmed|unconfirmed/i.test(note),
  });
}

const pairings = new Map();
for (const match of parsed) {
  const key = `${match.stage}|${match.group || ""}|${match.teamA}|${match.teamB}`;
  if (!pairings.has(key)) pairings.set(key, []);
  pairings.get(key).push(match);
}

const counters = {};
const matches = [];
const pairingOrder = [...pairings.keys()].sort((a, b) => {
  const [stageA, groupA, teamA1, teamA2] = a.split("|");
  const [stageB, groupB, teamB1, teamB2] = b.split("|");
  const stageRank = { group: 0, semifinal: 1, final: 2 };
  return (
    (stageRank[stageA] ?? 9) - (stageRank[stageB] ?? 9) ||
    String(groupA).localeCompare(String(groupB)) ||
    teamA1.localeCompare(teamB1) ||
    teamA2.localeCompare(teamB2)
  );
});

for (const key of pairingOrder) {
  const [stage, group] = key.split("|");
  const prefix = stage === "group" ? `G-${group}` : stage === "semifinal" ? "SF" : "F";
  const byEvent = Object.fromEntries(pairings.get(key).map((row) => [row.event, row]));
  const sample = pairings.get(key)[0];
  for (const event of EVENT_ORDER) {
    const row = byEvent[event] || {
      stage: sample.stage,
      group: sample.group,
      period: sample.period,
      teamA: sample.teamA,
      teamB: sample.teamB,
      event,
      games: [],
      gamesWonA: 0,
      gamesWonB: 0,
      winner: null,
      playersA: [],
      playersB: [],
      note: "",
      uncertain: false,
    };
    matches.push({
      id: nextId(prefix, counters),
      stage: row.stage,
      group: row.group,
      period: row.period,
      teamA: row.teamA,
      teamB: row.teamB,
      event: row.event,
      eventLabel: EVENT_LABEL[row.event],
      games: row.games,
      gamesWonA: row.gamesWonA,
      gamesWonB: row.gamesWonB,
      winner: row.winner,
      playersA: row.playersA,
      playersB: row.playersB,
      note: row.note || "",
      uncertain: row.uncertain,
    });
  }
}

mkdirSync(path.dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(matches, null, 2)}\n`);
console.log(`Wrote ${matches.length} matches to ${path.relative(root, outputPath)}`);
