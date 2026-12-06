"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/Ui";
import { FaceAvatar } from "@/components/FaceAvatar";
import { BADMINTON_EVENTS, type BadmintonEventKey } from "@/lib/types";
import type { BadmintonLeagueMatch, BadmintonPairing } from "@/lib/badminton-matches";

export type RosterPerson = { id: string; name: string };

function eventTitle(match: BadmintonLeagueMatch) {
  return match.eventLabel || BADMINTON_EVENTS.find((row) => row.key === match.event)?.full || match.event;
}

function classHref(team: string) {
  return `/classes/${team.trim().toLowerCase()}`;
}

function slotsFor(event: BadmintonEventKey) {
  return event === "ms" || event === "ws" ? 1 : 2;
}

function WinnerName({ name, winner }: { name: string; winner?: string | null }) {
  return <span className={winner === name ? "text-gold-dark" : "text-berkeley"}>{name}</span>;
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-3 w-3 shrink-0 text-gold-dark transition-transform duration-200 ${open ? "rotate-90" : ""}`}
      viewBox="0 0 12 12"
      fill="none"
    >
      <path d="M4 2.25 8.5 6 4 9.75" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function findPlayer(roster: RosterPerson[], name: string) {
  const key = name.trim().toLowerCase();
  if (!key) return undefined;
  return roster.find((row) => row.name.trim().toLowerCase() === key);
}

function PlayerChip({ name, seed, roster }: { name?: string; seed: string; roster: RosterPerson[] }) {
  const label = name?.trim() || "";
  const person = label ? findPlayer(roster, label) : undefined;
  const body = (
    <>
      <FaceAvatar name={label || seed} />
      <span className={`mt-1 max-w-[6.5rem] text-center text-xs leading-4 ${person ? "hover:text-gold-dark" : "text-berkeley/45"}`}>
        {label || "To be filled"}
      </span>
    </>
  );
  if (!person) {
    return <div className="flex flex-col items-center">{body}</div>;
  }
  return (
    <Link href={`/players/${person.id}`} className="flex flex-col items-center">
      {body}
    </Link>
  );
}

function Side({
  team,
  winner,
  names,
  event,
  roster,
}: {
  team: string;
  winner: string | null;
  names: string[];
  event: BadmintonEventKey;
  roster: RosterPerson[];
}) {
  const slots = Array.from({ length: slotsFor(event) }, (_, index) => names[index] || "");
  return (
    <div className="min-w-0 text-center">
      <Link href={classHref(team)} className={`text-lg font-bold hover:underline ${winner === team ? "text-gold-dark" : "text-berkeley"}`}>
        {team}
      </Link>
      <div className="mt-3 flex flex-wrap justify-center gap-4">
        {slots.map((name, index) => (
          <PlayerChip key={`${team}-${index}`} name={name} seed={`${team}-${event}-${index}`} roster={roster} />
        ))}
      </div>
    </div>
  );
}

function EventRow({ match, roster }: { match: BadmintonLeagueMatch; roster: RosterPerson[] }) {
  const [open, setOpen] = useState(false);
  const empty = !match.winner && match.games.length === 0;
  const score = empty ? "No data yet" : match.games.length ? `${match.gamesWonA}-${match.gamesWonB}` : "No scores yet";

  return (
    <details
      className="border-b border-black/5 last:border-0"
      open={open}
      onToggle={(event) => {
        if (event.currentTarget !== event.target) return;
        setOpen(event.currentTarget.open);
      }}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-3 marker:content-none [&::-webkit-details-marker]:hidden">
        <Chevron open={open} />
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-1 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-3">
          <p className="text-sm font-semibold">{eventTitle(match)}</p>
          <p className="min-w-0 break-words text-sm">
            <WinnerName name={match.teamA} winner={match.winner} />
            <span className="text-berkeley/40"> vs </span>
            <WinnerName name={match.teamB} winner={match.winner} />
          </p>
          <p className="text-sm tabular-nums text-berkeley/70">{score}</p>
        </div>
      </summary>
      <div className="bg-paper/70 px-3 py-5">
        <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-[1fr_auto_1fr] sm:gap-6">
          <Side team={match.teamA} winner={match.winner} names={match.playersA} event={match.event} roster={roster} />
          <div className="mx-auto w-28 text-center text-sm tabular-nums text-berkeley">
            {match.games.length === 0 ? (
              <p className="text-berkeley/55">{match.winner ? "No scores yet" : "No data yet"}</p>
            ) : (
              <>
                {match.games.map((game, index) => (
                  <p key={`${match.id}-g${index}`} className="leading-7">
                    {game.a}-{game.b}
                  </p>
                ))}
                <div className="mx-auto my-2 w-12 border-t border-berkeley/25" />
                <p className="font-semibold">
                  {match.gamesWonA}-{match.gamesWonB}
                </p>
              </>
            )}
          </div>
          <Side team={match.teamB} winner={match.winner} names={match.playersB} event={match.event} roster={roster} />
        </div>
        {match.note ? <p className="mt-4 break-words text-center text-sm text-berkeley/60">{match.note}</p> : null}
        {match.uncertain ? (
          <p className="label-ui mt-3 text-center text-[0.65rem] text-gold-dark">Pending confirmation</p>
        ) : null}
      </div>
    </details>
  );
}

function PairingFolder({
  pairing,
  startOpen,
  roster,
}: {
  pairing: BadmintonPairing;
  startOpen: boolean;
  roster: RosterPerson[];
}) {
  const [open, setOpen] = useState(startOpen);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (decodeURIComponent(window.location.hash.slice(1)) !== pairing.key) return;
    setOpen(true);
    setFocused(true);
    window.requestAnimationFrame(() => {
      document.getElementById(pairing.key)?.scrollIntoView({ block: "start" });
    });
  }, [pairing.key]);
  const empty = pairing.events.every((row) => !row.winner && row.games.length === 0);
  const headline = pairing.complete ? `${pairing.winsA}:${pairing.winsB}` : empty ? "No data yet" : "Not decided";
  const dualWinner = pairing.complete
    ? pairing.winsA > pairing.winsB
      ? pairing.teamA
      : pairing.winsB > pairing.winsA
        ? pairing.teamB
        : null
    : null;

  return (
    <details
      id={pairing.key}
      className={`group/folder scroll-mt-24 overflow-hidden rounded-xl border bg-white ${
        focused ? "border-gold ring-2 ring-gold/70" : "border-berkeley/10"
      }`}
      open={open}
      onToggle={(event) => {
        if (event.currentTarget !== event.target) return;
        setOpen(event.currentTarget.open);
      }}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 marker:content-none [&::-webkit-details-marker]:hidden">
        <Chevron open={open} />
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-2">
          <p className="min-w-0 text-lg">
            <WinnerName name={pairing.teamA} winner={dualWinner} />
            <span className="mx-2 tabular-nums text-berkeley/50">{headline}</span>
            <WinnerName name={pairing.teamB} winner={dualWinner} />
          </p>
          {!pairing.complete ? (
            <span className="label-ui text-[0.65rem] text-berkeley/45">
              {headline === "No data yet" ? "No data yet" : "Not decided"}
            </span>
          ) : null}
        </div>
      </summary>
      <div className="border-t border-black/5">
        {pairing.events.map((match) => (
          <EventRow key={match.id} match={match} roster={roster} />
        ))}
      </div>
    </details>
  );
}

export function BadmintonMatchDetails({
  pairings,
  roster = [],
}: {
  pairings: BadmintonPairing[];
  roster?: RosterPerson[];
}) {
  const groupA = pairings.filter((row) => row.stage === "group" && row.group === "A");
  const groupB = pairings.filter((row) => row.stage === "group" && row.group === "B");
  const semis = pairings.filter((row) => row.stage === "semifinal");
  const final = pairings.filter((row) => row.stage === "final");

  return (
    <div className="space-y-10 overflow-x-hidden">
      <section className="space-y-5">
        <h2 className="font-heading text-2xl text-berkeley md:text-3xl">Group stage</h2>
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <p className="label-ui text-[0.75rem] text-berkeley/50">Group A</p>
            {groupA.map((pairing) => (
              <PairingFolder key={pairing.key} pairing={pairing} startOpen={false} roster={roster} />
            ))}
          </div>
          <div className="space-y-3">
            <p className="label-ui text-[0.75rem] text-berkeley/50">Group B</p>
            {groupB.map((pairing) => (
              <PairingFolder key={pairing.key} pairing={pairing} startOpen={false} roster={roster} />
            ))}
          </div>
        </div>
      </section>
      <section className="space-y-5">
        <h2 className="font-heading text-2xl text-berkeley md:text-3xl">Semifinals</h2>
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
          {semis.map((pairing) => (
            <PairingFolder key={pairing.key} pairing={pairing} startOpen roster={roster} />
          ))}
        </div>
      </section>
      <section className="space-y-5">
        <h2 className="font-heading text-2xl text-berkeley md:text-3xl">Final</h2>
        {final.map((pairing) => (
          <PairingFolder key={pairing.key} pairing={pairing} startOpen roster={roster} />
        ))}
      </section>
    </div>
  );
}

export function BadmintonMatchDetailsEmpty() {
  return <Card>No badminton league matches yet.</Card>;
}
