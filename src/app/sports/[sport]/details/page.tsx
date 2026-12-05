import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isSport, sportLabel } from "@/lib/sports";
import { PageHeader } from "@/components/Ui";
import { BadmintonMatchDetails, BadmintonMatchDetailsEmpty } from "@/components/BadmintonMatchDetails";
import { allPlayers } from "@/data/queries";
import { allBadmintonLeagueMatches, badmintonPairings } from "@/lib/badminton-matches";

type Props = { params: Promise<{ sport: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sport } = await params;
  return { title: isSport(sport) ? `${sportLabel(sport)} match details` : "Match details" };
}

export default async function MatchDetailsPage({ params }: Props) {
  const { sport } = await params;
  if (!isSport(sport) || sport !== "badminton") notFound();
  const matches = allBadmintonLeagueMatches();
  const pairings = badmintonPairings(matches);

  return (
    <div>
      <PageHeader
        kicker={sportLabel(sport)}
        title="Match details"
        lede="Every rubber in the class badminton league, grouped by stage and dual meet."
      />
      {pairings.length ? (
        <BadmintonMatchDetails
          pairings={pairings}
          roster={allPlayers().map((row) => ({ id: row.id, name: row.name }))}
        />
      ) : (
        <BadmintonMatchDetailsEmpty />
      )}
    </div>
  );
}
