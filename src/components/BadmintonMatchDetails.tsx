import { Card } from "@/components/Ui";
import {
  eventTitle,
  playerLine,
  type BadmintonLeagueMatch,
  type BadmintonPairing,
} from "@/lib/badminton-matches";

function StageHeading({ children }: { children: string }) {
  return <h2 className="font-heading text-2xl text-berkeley md:text-3xl">{children}</h2>;
}

function WinnerName({ name, winner }: { name: string; winner?: string | null }) {
  return <span className={winner === name ? "text-gold-dark" : "text-berkeley"}>{name}</span>;
}

function EventRow({ match }: { match: BadmintonLeagueMatch }) {
  const empty = !match.winner && match.games.length === 0;
  const score = empty
    ? "No data yet"
    : match.games.length
      ? `${match.gamesWonA}:${match.gamesWonB}`
      : "No scores yet";

  return (
    <details className="border-b border-black/5 last:border-0">
      <summary className="cursor-pointer list-none px-3 py-3 marker:content-none [&::-webkit-details-marker]:hidden">
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-3">
          <p className="text-sm font-semibold">{eventTitle(match)}</p>
          <p className="min-w-0 break-words text-sm">
            <WinnerName name={match.teamA} winner={match.winner} />
            <span className="text-berkeley/40"> vs </span>
            <WinnerName name={match.teamB} winner={match.winner} />
          </p>
          <p className="text-sm tabular-nums text-berkeley/70">{score}</p>
          <p className="min-w-0 break-words text-sm">
            {match.winner ? (
              <>
                Winner: <span className="font-medium text-gold-dark">{match.winner}</span>
              </>
            ) : (
              <span className="text-berkeley/50">{empty ? "No data yet" : "Unfinished"}</span>
            )}
          </p>
        </div>
      </summary>
      <div className="space-y-3 bg-paper/60 px-3 py-3 text-sm">
        <div>
          <p className="label-ui text-[0.65rem] text-berkeley/45">Games</p>
          {match.games.length === 0 ? (
            <p className="mt-1 text-berkeley/60">{match.winner ? "No scores yet" : "No data yet"}</p>
          ) : (
            <ol className="mt-1 space-y-1">
              {match.games.map((game, index) => (
                <li key={`${match.id}-g${index}`} className="tabular-nums">
                  Game {index + 1}: {game.a}–{game.b}
                </li>
              ))}
            </ol>
          )}
        </div>
        <p>
          Winner: {match.winner ? <span className="font-medium text-gold-dark">{match.winner}</span> : "—"}
        </p>
        <p className="min-w-0 break-words">
          {match.teamA} players: {playerLine(match.playersA)}
        </p>
        <p className="min-w-0 break-words">
          {match.teamB} players: {playerLine(match.playersB)}
        </p>
        {match.note ? <p className="min-w-0 break-words">Note: {match.note}</p> : null}
        {match.uncertain ? (
          <p className="label-ui text-[0.65rem] text-gold-dark">Pending confirmation</p>
        ) : null}
      </div>
    </details>
  );
}

function PairingFolder({ pairing, defaultOpen }: { pairing: BadmintonPairing; defaultOpen: boolean }) {
  const empty = pairing.events.every((row) => !row.winner && row.games.length === 0);
  const headline = pairing.complete ? `${pairing.winsA}:${pairing.winsB}` : empty ? "No data yet" : "Unfinished";
  const dualWinner = pairing.complete
    ? pairing.winsA > pairing.winsB
      ? pairing.teamA
      : pairing.winsB > pairing.winsA
        ? pairing.teamB
        : null
    : null;

  return (
    <details
      className="overflow-hidden rounded-xl border border-berkeley/10 bg-white"
      {...(defaultOpen ? { open: true } : {})}
    >
      <summary className="cursor-pointer list-none px-4 py-3 marker:content-none [&::-webkit-details-marker]:hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="min-w-0 text-lg">
            <WinnerName name={pairing.teamA} winner={dualWinner} />
            <span className="mx-2 tabular-nums text-berkeley/50">{headline}</span>
            <WinnerName name={pairing.teamB} winner={dualWinner} />
          </p>
          {!pairing.complete ? (
            <span className="label-ui text-[0.65rem] text-berkeley/45">
              {headline === "No data yet" ? "No data yet" : "Unfinished"}
            </span>
          ) : null}
        </div>
      </summary>
      <div className="border-t border-black/5">
        {pairing.events.map((match) => (
          <EventRow key={match.id} match={match} />
        ))}
      </div>
    </details>
  );
}

export function BadmintonMatchDetails({ pairings }: { pairings: BadmintonPairing[] }) {
  const groupA = pairings.filter((row) => row.stage === "group" && row.group === "A");
  const groupB = pairings.filter((row) => row.stage === "group" && row.group === "B");
  const semis = pairings.filter((row) => row.stage === "semifinal");
  const final = pairings.filter((row) => row.stage === "final");

  return (
    <div className="space-y-10 overflow-x-hidden">
      <section className="space-y-5">
        <StageHeading>Group stage</StageHeading>
        <div className="space-y-3">
          <p className="label-ui text-[0.75rem] text-berkeley/50">Group A</p>
          {groupA.map((pairing) => (
            <PairingFolder key={pairing.key} pairing={pairing} defaultOpen={false} />
          ))}
        </div>
        <div className="space-y-3">
          <p className="label-ui text-[0.75rem] text-berkeley/50">Group B</p>
          {groupB.map((pairing) => (
            <PairingFolder key={pairing.key} pairing={pairing} defaultOpen={false} />
          ))}
        </div>
      </section>
      <section className="space-y-5">
        <StageHeading>Semifinals</StageHeading>
        {semis.map((pairing) => (
          <PairingFolder key={pairing.key} pairing={pairing} defaultOpen />
        ))}
      </section>
      <section className="space-y-5">
        <StageHeading>Final</StageHeading>
        {final.map((pairing) => (
          <PairingFolder key={pairing.key} pairing={pairing} defaultOpen />
        ))}
      </section>
    </div>
  );
}

export function BadmintonMatchDetailsEmpty() {
  return <Card>No badminton league matches yet.</Card>;
}
