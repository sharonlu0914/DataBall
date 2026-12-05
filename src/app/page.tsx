import { RecentsBoard } from "@/components/RecentsBoard";
import { HomeScrollCue } from "@/components/HomeScrollCue";
import { readBoard } from "@/lib/board-store";
import { allNews } from "@/lib/news-store";
import { isEditor } from "@/lib/auth";
import { homeMatchCards, homeSlate } from "@/lib/slate";

export default async function Home() {
  const [widgets, posts, editor] = await Promise.all([readBoard(), allNews(), isEditor()]);
  const slate = homeSlate();
  const matches = homeMatchCards();

  return (
    <div>
      <div className="relative left-1/2 w-screen max-w-[100vw] -translate-x-1/2 -mt-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/home-hero.jpg"
          alt="DataBall"
          className="block h-auto w-full bg-[#003262] contrast-[1.12] saturate-[1.08] brightness-[1.06]"
        />
        <HomeScrollCue />
      </div>
      <div id="recents" className="scroll-mt-24 pt-10">
        <RecentsBoard widgets={widgets} posts={posts} isEditor={editor} slate={slate} matches={matches} />
      </div>
    </div>
  );
}
