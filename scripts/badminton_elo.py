#!/usr/bin/env python3
"""Class badminton Elo: plain vs margin-weighted.

  python3 scripts/badminton_elo.py

Reads data/badminton-matches.json (rubber-level records). Does not write matches files.
"""

from __future__ import annotations

import json
import math
from collections import defaultdict
from pathlib import Path

# --- parameters (keep out of the formulas) ---
K = 24
REF_MARGIN = 8
MARGIN_CAP = 20
INIT_RATING = 1500
SCALE = 400

ROOT = Path(__file__).resolve().parents[1]
MATCHES_PATH = ROOT / "data" / "badminton-matches.json"
OUT_DIR = ROOT / "data" / "elo-out"
RATINGS_PATH = ROOT / "data" / "ratings.json"

STAGE_RANK = {
    "group": 0,
    "小组赛": 0,
    "semifinal": 1,
    "半决赛": 1,
    "final": 2,
    "决赛": 2,
}
STAGE_LABEL = {
    0: "Group",
    1: "Semifinals",
    2: "Final",
}
EVENT_LABEL = {
    "ms": "MS",
    "ws": "WS",
    "md": "MD",
    "wd": "WD",
    "xd": "XD",
}


def expected(own: float, opp: float) -> float:
    """P(own beats opp)."""
    return 1.0 / (1.0 + 10 ** ((opp - own) / SCALE))


def point_margin(games: list) -> int | None:
    if not games:
        return None
    a = sum(int(g["a"]) for g in games)
    b = sum(int(g["b"]) for g in games)
    return abs(a - b)


def margin_multiplier(games: list) -> float:
    """M = 1 when there is no score sheet."""
    diff = point_margin(games)
    if diff is None:
        return 1.0
    capped = min(diff, MARGIN_CAP)
    return math.log(1 + capped) / math.log(1 + REF_MARGIN)


def round_key(match: dict) -> tuple:
    stage = STAGE_RANK.get(match.get("stage"), 9)
    period = match.get("period")
    if stage == 0:
        return (stage, int(period or 0))
    return (stage, 0)


def round_label(key: tuple) -> str:
    stage, period = key
    if stage == 0:
        return f"Group period {period}"
    return STAGE_LABEL.get(stage, str(stage))


def load_matches() -> list[dict]:
    rows = json.loads(MATCHES_PATH.read_text(encoding="utf-8"))
    playable = []
    for row in rows:
        winner = (row.get("winner") or "").strip()
        if not winner:
            continue
        if winner not in (row["teamA"], row["teamB"]):
            continue
        playable.append(row)
    playable.sort(key=lambda m: (*round_key(m), m.get("id") or ""))
    return playable


def clip_p(p: float) -> float:
    return min(1 - 1e-15, max(1e-15, p))


def run(matches: list[dict], use_margin: bool) -> dict:
    teams = sorted({m["teamA"] for m in matches} | {m["teamB"] for m in matches})
    rating = {t: float(INIT_RATING) for t in teams}
    games_played = {t: 0 for t in teams}
    history = [{"round": "start", "label": "Start", "ratings": dict(rating)}]
    details = []
    preds = []  # (p_teamA, y_teamA_won)

    buckets: dict[tuple, list] = defaultdict(list)
    for match in matches:
        buckets[round_key(match)].append(match)

    for key in sorted(buckets):
        batch = buckets[key]
        pre = dict(rating)
        deltas = {t: 0.0 for t in teams}

        for match in batch:
            a, b = match["teamA"], match["teamB"]
            ra, rb = pre[a], pre[b]
            ea = expected(ra, rb)
            eb = expected(rb, ra)
            sa = 1.0 if match["winner"] == a else 0.0
            sb = 1.0 - sa
            m = margin_multiplier(match.get("games") or []) if use_margin else 1.0
            da = K * m * (sa - ea)
            db = K * m * (sb - eb)
            deltas[a] += da
            deltas[b] += db
            games_played[a] += 1
            games_played[b] += 1
            preds.append((ea, sa))
            details.append(
                {
                    "id": match["id"],
                    "round": round_label(key),
                    "teamA": a,
                    "teamB": b,
                    "event": EVENT_LABEL.get(match.get("event"), match.get("event")),
                    "ratingA_before": ra,
                    "ratingB_before": rb,
                    "pA": ea,
                    "winner": match["winner"],
                    "margin_points": point_margin(match.get("games") or []),
                    "M": m if use_margin else 1.0,
                    "ratingA_after": ra + da,
                    "ratingB_after": rb + db,
                }
            )

        for t in teams:
            rating[t] += deltas[t]
        history.append({"round": f"{key[0]}-{key[1]}", "label": round_label(key), "ratings": dict(rating)})

    n = len(preds)
    hits = sum(1 for p, y in preds if (p > 0.5 and y == 1) or (p < 0.5 and y == 0))
    brier = sum((p - y) ** 2 for p, y in preds) / n
    logloss = sum(-(y * math.log(clip_p(p)) + (1 - y) * math.log(clip_p(1 - p))) for p, y in preds) / n
    ties = sum(1 for p, _ in preds if p == 0.5)

    table = sorted(
        [{"team": t, "rating": rating[t], "games": games_played[t]} for t in teams],
        key=lambda r: (-r["rating"], r["team"]),
    )
    return {
        "name": "margin" if use_margin else "plain",
        "table": table,
        "details": details,
        "history": history,
        "metrics": {
            "n": n,
            "accuracy": hits / n,
            "hits": hits,
            "p50": ties,
            "brier": brier,
            "log_loss": logloss,
        },
        "ratings": dict(rating),
    }


def fmt(n: float, d: int = 1) -> str:
    return f"{n:.{d}f}"


def print_table(title: str, table: list[dict]) -> None:
    print(f"\n=== {title} ===")
    print(f"{'Rank':<6}{'Class':<10}{'Rating':>10}{'Games':>8}")
    for i, row in enumerate(table, 1):
        print(f"{i:<6}{row['team']:<10}{fmt(row['rating'], 2):>10}{row['games']:>8}")


def print_details(title: str, rows: list[dict]) -> None:
    print(f"\n=== {title} ===")
    head = (
        f"{'id':<8}{'event':<6}{'match':<16}{'pre A':>8}{'pre B':>8}"
        f"{'P(A)':>8}{'res':>8}{'diff':>6}{'M':>6}{'post A':>8}{'post B':>8}"
    )
    print(head)
    for r in rows:
        diff = "—" if r["margin_points"] is None else str(r["margin_points"])
        print(
            f"{r['id']:<8}{r['event']:<6}{r['teamA']+' vs '+r['teamB']:<16}"
            f"{fmt(r['ratingA_before']):>8}{fmt(r['ratingB_before']):>8}"
            f"{fmt(r['pA'], 3):>8}{r['winner']:>8}{diff:>6}{fmt(r['M'], 2):>6}"
            f"{fmt(r['ratingA_after']):>8}{fmt(r['ratingB_after']):>8}"
        )


def print_metrics(plain: dict, margin: dict) -> None:
    print("\n=== Walk-forward metrics ===")
    print("Predictions use only ratings from earlier rounds; the round is then applied at once.")
    print("Round 1 is Group period 1: every class starts at 1500, so P = 0.5 for all of those rubbers.")
    print(f"{'':<16}{'plain':>12}{'margin':>12}")
    for key, label in (("n", "Matches"), ("hits", "Correct"), ("p50", "P=0.5"), ("accuracy", "Accuracy"), ("brier", "Brier"), ("log_loss", "Log loss")):
        a, b = plain["metrics"][key], margin["metrics"][key]
        if key in ("accuracy", "brier", "log_loss"):
            print(f"{label:<16}{a:>12.4f}{b:>12.4f}")
        else:
            print(f"{label:<16}{a:>12}{b:>12}")
    print("Accuracy counts P=0.5 as a miss (no predicted winner). Lower Brier / log loss is better.")


def svg_chart(path: Path, history: list[dict], title: str) -> None:
    teams = sorted(history[0]["ratings"])
    colors = ["#003262", "#FDB515", "#2D6A4F", "#C4820E", "#6C4C9F", "#8C1515"]
    palette = {t: colors[i % len(colors)] for i, t in enumerate(teams)}
    w, h = 860, 420
    pad_l, pad_r, pad_t, pad_b = 56, 140, 40, 56
    xs = list(range(len(history)))
    ys = [history[i]["ratings"][t] for i in xs for t in teams]
    lo, hi = min(ys) - 20, max(ys) + 20

    def x_pos(i: int) -> float:
        return pad_l + i * (w - pad_l - pad_r) / max(1, len(history) - 1)

    def y_pos(v: float) -> float:
        return pad_t + (hi - v) / (hi - lo) * (h - pad_t - pad_b)

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">',
        '<rect width="100%" height="100%" fill="#f7f3ea"/>',
        f'<text x="{pad_l}" y="24" font-family="system-ui" font-size="16" fill="#003262">{title}</text>',
    ]
    for tick in range(int(lo // 20 * 20), int(hi) + 1, 40):
        y = y_pos(tick)
        parts.append(f'<line x1="{pad_l}" y1="{y:.1f}" x2="{w - pad_r}" y2="{y:.1f}" stroke="#003262" stroke-opacity="0.08"/>')
        parts.append(f'<text x="{pad_l - 8}" y="{y + 4:.1f}" text-anchor="end" font-size="11" fill="#003262" font-family="system-ui">{tick}</text>')
    for i, snap in enumerate(history):
        x = x_pos(i)
        parts.append(f'<text x="{x:.1f}" y="{h - 18}" text-anchor="middle" font-size="10" fill="#003262" font-family="system-ui">{snap["label"]}</text>')
    for t in teams:
        pts = " ".join(f"{x_pos(i):.1f},{y_pos(snap['ratings'][t]):.1f}" for i, snap in enumerate(history))
        parts.append(f'<polyline fill="none" stroke="{palette[t]}" stroke-width="2.2" points="{pts}"/>')
        last = history[-1]["ratings"][t]
        parts.append(
            f'<text x="{w - pad_r + 8}" y="{y_pos(last) + 4:.1f}" font-size="12" fill="{palette[t]}" font-family="system-ui">{t}</text>'
        )
    parts.append("</svg>")
    path.write_text("\n".join(parts), encoding="utf-8")


def write_ratings(plain: dict, margin: dict) -> None:
    payload = {
        "params": {
            "k": K,
            "scale": SCALE,
            "init": INIT_RATING,
            "ref_margin": REF_MARGIN,
            "margin_cap": MARGIN_CAP,
        },
        "plain": {
            "ratings": plain["table"],
            "history": plain["history"],
            "metrics": plain["metrics"],
        },
        "margin": {
            "ratings": margin["table"],
            "history": margin["history"],
            "metrics": margin["metrics"],
        },
        "note": "Small sample (tens of rubbers, six classes). Metric gaps may not be reliable.",
    }
    RATINGS_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    matches = load_matches()
    plain = run(matches, use_margin=False)
    margin = run(matches, use_margin=True)

    print_table("Plain Elo (final)", plain["table"])
    print_table("Margin Elo (final)", margin["table"])
    print_details("Plain Elo — each rubber", plain["details"])
    print_details("Margin Elo — each rubber", margin["details"])
    print_metrics(plain, margin)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    svg_chart(OUT_DIR / "elo-plain.svg", plain["history"], "Plain Elo")
    svg_chart(OUT_DIR / "elo-margin.svg", margin["history"], "Margin Elo")
    write_ratings(plain, margin)

    print(f"\nWrote {RATINGS_PATH.relative_to(ROOT)}")
    print(f"Wrote { (OUT_DIR / 'elo-plain.svg').relative_to(ROOT) }")
    print(f"Wrote { (OUT_DIR / 'elo-margin.svg').relative_to(ROOT) }")
    print("\nNote: sample is small (tens of rubbers, six classes). Differences in Accuracy / Brier / log loss may not be reliable.")


if __name__ == "__main__":
    main()
