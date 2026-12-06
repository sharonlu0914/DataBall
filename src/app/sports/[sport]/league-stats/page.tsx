import { redirect } from "next/navigation";

type Props = { params: Promise<{ sport: string }> };

export default async function LeagueStatsRedirect({ params }: Props) {
  const { sport } = await params;
  redirect(`/sports/${sport}/stats`);
}
