import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PageHeader } from "@/components/Ui";
import { sportLabel } from "@/lib/sports";
import { allNews } from "@/lib/news-store";
import { NewsBody } from "@/components/NewsBody";
import { isEditor } from "@/lib/auth";
import { DeleteStory, StoryComposer } from "@/components/AddStory";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = allNews().find((n) => n.slug === slug);
  return { title: post?.title ?? "News" };
}

export default async function NewsArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = allNews().find((n) => n.slug === slug);
  if (!post) notFound();
  const editor = await isEditor();

  return (
    <article>
      <div className="mb-10 flex items-start justify-between gap-5">
        <div className="min-w-0 flex-1">
          <PageHeader
            kicker={post.sport ? sportLabel(post.sport) : "News"}
            title={post.title}
            lede={`${post.date} · ${post.excerpt}`}
          />
          {editor ? (
            <div className="mt-2 flex flex-wrap gap-4">
              <StoryComposer post={post} triggerLabel="Edit story" />
              <DeleteStory slug={post.slug} />
            </div>
          ) : null}
        </div>
        {post.coverUrl ? (
          <div className="w-[8.5rem] shrink-0 sm:w-40 md:w-48 lg:w-56">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverUrl} alt="" className="h-auto w-full max-w-none object-contain" />
          </div>
        ) : null}
      </div>
      <NewsBody body={post.body} blocks={post.blocks} />
    </article>
  );
}
