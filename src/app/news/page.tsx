import Link from "next/link";
import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/Ui";
import { sportLabel } from "@/lib/sports";
import { allNews } from "@/lib/news-store";
import { isEditor } from "@/lib/auth";
import { AddStory, DeleteStory } from "@/components/AddStory";
import type { NewsPost } from "@/lib/types";

export const metadata: Metadata = { title: "News" };

function StoryCard({
  post,
  editor,
  tall,
}: {
  post: NewsPost;
  editor: boolean;
  tall?: boolean;
}) {
  return (
    <Card className={tall ? "flex h-full flex-col overflow-hidden p-0" : ""}>
      {post.coverUrl ? (
        <Link href={`/news/${post.slug}`} className={tall ? "relative block" : "block"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverUrl}
            alt=""
            className={
              tall
                ? "aspect-[3/4] w-full object-cover"
                : "mb-4 max-h-56 w-full rounded-lg object-cover"
            }
          />
          {tall ? (
            <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 via-black/25 to-transparent px-5 pb-16 pt-5">
              <p className="label-ui text-[0.7rem] text-white/80">
                {post.date}
                {post.sport ? ` · ${sportLabel(post.sport)}` : ""}
              </p>
              <h2 className="mt-2 text-3xl text-white drop-shadow">
                {post.title}
              </h2>
            </div>
          ) : null}
        </Link>
      ) : null}
      <div className={tall ? "flex flex-1 flex-col p-5" : ""}>
        {tall ? null : (
          <>
            <p className="label-ui text-[0.7rem] text-berkeley/50">
              {post.date}
              {post.sport ? ` · ${sportLabel(post.sport)}` : ""}
            </p>
            <h2 className="mt-2 text-2xl">
              <Link href={`/news/${post.slug}`} className="hover:text-gold-dark">
                {post.title}
              </Link>
            </h2>
          </>
        )}
        <p className={tall ? "text-berkeley/70" : "mt-2 text-berkeley/70"}>{post.excerpt}</p>
        {editor ? (
          <div className="mt-3 flex gap-4">
            <Link href={`/news/${post.slug}`} className="text-sm hover:underline">
              Edit
            </Link>
            <DeleteStory slug={post.slug} />
          </div>
        ) : null}
      </div>
    </Card>
  );
}

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const [posts, editor] = await Promise.all([allNews(), isEditor()]);
  const tall = posts.filter((post) => Boolean(post.coverUrl));
  const short = posts.filter((post) => !post.coverUrl);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          kicker="News"
          title="The desk"
          lede="Match previews, Sports Day notes, and league stories."
        />
        {editor ? (
          <div className="pt-8">
            <AddStory />
          </div>
        ) : null}
      </div>
      {error ? <p className="mb-6 text-sm text-gold-dark">Title and body are required.</p> : null}
      {posts.length === 0 ? <p className="text-sm text-berkeley/60">No stories yet.</p> : null}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <div className="order-2 flex flex-col gap-4 md:order-1">
          {short.map((post) => (
            <StoryCard key={post.slug} post={post} editor={editor} />
          ))}
        </div>
        <div className="order-1 flex flex-col gap-4 md:order-2">
          {tall.map((post) => (
            <StoryCard key={post.slug} post={post} editor={editor} tall />
          ))}
        </div>
      </div>
    </div>
  );
}
