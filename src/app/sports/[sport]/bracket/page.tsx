import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isSport, shortTeamName, sportLabel } from "@/lib/sports";
import { allClasses, getTeam, matchesForSport, teamsForSport } from "@/data/queries";
import { groupStandings } from "@/lib/league-store";
import { badmintonGroupTable, eventValue } from "@/lib/badminton";
import { PageHeader } from "@/components/Ui";
import { BadmintonPointsEditor, BracketEditor, MatchBox } from "@/components/LeagueEditors";
import { isEditor } from "@/lib/auth";
import { BADMINTON_EVENTS, type Match, type Sport, type Team } from "@/lib/types";

type Props = { params: Promise<{ sport: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sport } = await params;
  return { title: isSport(sport) ? `${sportLabel(sport)} bracket` : "Bracket" };
}

function GroupPanel({
  sport,
  group,
  games,
}: {
  sport: Parameters<typeof groupStandings>[0];
  group: "A" | "B";
  games: Match[];
}) {
  const table = groupStandings(sport, group);
  return (
    <section className="space-y-4">
      <h2 className="label-ui text-[0.75rem] text-berkeley/50">Group {group}</h2>
      <div className="overflow-hidden rounded border border-black/15 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/10 bg-berkeley text-paper">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Team</th>
              <th className="px-3 py-2">W</th>
              <th className="px-3 py-2">PD</th>
            </tr>
          </thead>
          <tbody>
            {table.map((row, index) => (
              <tr key={row.team.id} className="border-b border-black/5">
                <td className="px-3 py-2">{index + 1}</td>
                <td className="px-3 py-2 font-medium">
                  <Link href={`/classes/${row.team.classId}`} className="hover:text-gold-dark">
                    {shortTeamName(row.team.name)}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.wins}</td>
                <td className="px-3 py-2">{row.pd}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-2">
        {games.map((match) => (
          <MatchBox key={match.id} match={match} teamA={getTeam(match.teamAId)} teamB={getTeam(match.teamBId)} />
        ))}
      </div>
    </section>
  );
}

function cell(value: number | null) {
  return value === null ? "—" : value;
}

function BadmintonGroupTable({
  group,
  teams,
  games,
}: {
  group: "A" | "B";
  teams: Team[];
  games: Match[];
}) {
  const rows = badmintonGroupTable(
    teams.filter((team) => team.group === group),
    games.filter((match) => match.round === `Group ${group}`),
  );
  return (
    <section className="space-y-3">
      <h2 className="label-ui text-[0.75rem] text-berkeley/50">Group {group}</h2>
      <div className="overflow-x-auto rounded-xl border border-black/15 bg-white">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead className="border-b border-black/10 bg-berkeley text-paper">
            <tr>
              <th className="px-3 py-2">Class</th>
              {BADMINTON_EVENTS.map((event) => (
                <th key={event.key} className="px-3 py-2 text-right" title={event.full}>
                  {event.label}
                </th>
              ))}
              <th className="px-3 py-2 text-right">Points</th>
              <th className="px-3 py-2 text-right">Rank</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.team.id} className="border-b border-black/5 even:bg-paper/60">
                <td className="px-3 py-2.5 font-medium">
                  <Link href={`/classes/${row.team.classId}`} className="hover:text-gold-dark">
                    {shortTeamName(row.team.name)}
                  </Link>
                </td>
                {BADMINTON_EVENTS.map((event) => (
                  <td key={event.key} className="px-3 py-2.5 text-right tabular-nums">
                    {cell(eventValue(row.team, event.key))}
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{cell(row.points)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{cell(row.rank)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function BadmintonBracket({
  sport,
  teams,
  games,
  semis,
  final,
  editor,
}: {
  sport: Sport;
  teams: Team[];
  games: Match[];
  semis: Match[];
  final?: Match;
  editor: boolean;
}) {
  const sf1 = semis.find((m) => m.id === "bd-sf1") ?? semis[0];
  const sf2 = semis.find((m) => m.id === "bd-sf2") ?? semis[1];
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          kicker={sportLabel(sport)}
          title="Team League"
          lede="Each class is a team. Group points come from five events — men's / women's singles and doubles, plus mixed doubles. Top two from each group advance. If two classes are tied on points, the head-to-head result between them decides rank. The final is still open."
        />
        {editor ? (
          <div className="pt-8">
            <BracketEditor sport={sport} teams={teams} classes={allClasses()} />
          </div>
        ) : null}
      </div>

      <p className="text-sm text-berkeley/65">
        {BADMINTON_EVENTS.map((event) => `${event.label} · ${event.full}`).join("   ")}
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <BadmintonGroupTable group="A" teams={teams} games={games} />
        <BadmintonGroupTable group="B" teams={teams} games={games} />
      </div>
      <p className="text-center text-sm text-gold-dark">Top two from each group advance</p>
      <p className="text-center text-sm text-berkeley/60">
        Tied on points: rank follows the match between those two classes.
      </p>

      {editor ? <BadmintonPointsEditor teams={teams} /> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_minmax(16rem,0.7fr)]">
        <section className="space-y-4">
          <h2 className="label-ui text-[0.75rem] text-berkeley/50">Semifinals</h2>
          <div className="space-y-4">
            {sf1 ? (
              <MatchBox match={sf1} teamA={getTeam(sf1.teamAId)} teamB={getTeam(sf1.teamBId)} />
            ) : null}
            {sf2 ? (
              <MatchBox match={sf2} teamA={getTeam(sf2.teamAId)} teamB={getTeam(sf2.teamBId)} />
            ) : null}
          </div>
        </section>
        <section className="space-y-4 rounded-xl border-2 border-berkeley bg-white p-4">
          <p className="label-ui text-center text-[0.7rem] text-gold-dark">Final</p>
          {final ? (
            <MatchBox match={final} teamA={getTeam(final.teamAId)} teamB={getTeam(final.teamBId)} />
          ) : (
            <p className="text-center text-sm text-berkeley/50">Finalists TBD</p>
          )}
          <p className="text-center text-sm text-berkeley/50">Champion TBD</p>
        </section>
      </div>
    </div>
  );
}

export default async function BracketPage({ params }: Props) {
  const { sport } = await params;
  if (!isSport(sport)) notFound();
  const games = matchesForSport(sport);
  const groupA = games.filter((m) => m.round === "Group A");
  const groupB = games.filter((m) => m.round === "Group B");
  const semis = games.filter((m) => m.round === "Semifinal");
  const final = games.find((m) => m.round === "Final");
  const editor = await isEditor();
  const teams = teamsForSport(sport);

  if (sport === "badminton") {
    return (
      <BadmintonBracket sport={sport} teams={teams} games={games} semis={semis} final={final} editor={editor} />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          kicker={sportLabel(sport)}
          title="Bracket"
          lede="Six teams, two groups, round-robin. Top two advance to the semifinals, then the championship. Team names open the class profile; scores open the match."
        />
        {editor ? (
          <div className="pt-8">
            <BracketEditor sport={sport} teams={teams} classes={allClasses()} />
          </div>
        ) : null}
      </div>

      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(220px,0.85fr)_minmax(0,1fr)]">
        <GroupPanel sport={sport} group="A" games={groupA} />

        <section className="min-w-0 space-y-4">
          <p className="label-ui text-center text-[0.75rem] text-gold-dark">Knockout</p>
          <div className="space-y-3">
            <p className="text-center text-xs uppercase tracking-widest text-berkeley/45">Semifinal · A1 vs B2</p>
            {semis[0] ? (
              <MatchBox match={semis[0]} teamA={getTeam(semis[0].teamAId)} teamB={getTeam(semis[0].teamBId)} />
            ) : (
              <p className="text-center text-sm text-berkeley/50">A1 vs B2</p>
            )}
            <p className="text-center text-xs uppercase tracking-widest text-berkeley/45">Semifinal · B1 vs A2</p>
            {semis[1] ? (
              <MatchBox match={semis[1]} teamA={getTeam(semis[1].teamAId)} teamB={getTeam(semis[1].teamBId)} />
            ) : (
              <p className="text-center text-sm text-berkeley/50">B1 vs A2</p>
            )}
          </div>
          <div className="space-y-3 rounded-xl border-2 border-berkeley bg-white p-4">
            <p className="label-ui text-center text-[0.7rem] text-gold-dark">Championship</p>
            {final ? (
              <MatchBox match={final} teamA={getTeam(final.teamAId)} teamB={getTeam(final.teamBId)} />
            ) : (
              <p className="text-center text-sm text-berkeley/50">Finalists TBD</p>
            )}
            {final && final.scoreA !== null && final.scoreB !== null ? (
              <p className="text-center font-heading text-2xl">
                {(final.scoreA > final.scoreB ? getTeam(final.teamAId) : getTeam(final.teamBId))?.name}
              </p>
            ) : null}
          </div>
        </section>

        <GroupPanel sport={sport} group="B" games={groupB} />
      </div>
    </div>
  );
}
