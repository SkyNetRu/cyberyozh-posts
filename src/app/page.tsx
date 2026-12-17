import { Suspense } from "react";

import { PostGrid } from "@/components/post-card";
import { ShowMoreLink } from "@/components/show-more-link";
import { getPostsPage, POSTS_PER_PAGE } from "@/lib/api";
import { parsePage } from "@/lib/text";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <section className="mb-10">
        <p className="mb-2 font-mono text-xs uppercase tracking-widest text-accent">Feed</p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Latest posts</h1>
        <p className="mt-3 max-w-xl text-muted">
          Everything here comes from the JSONPlaceholder API. Open any post to read it in full and
          join the discussion.
        </p>
      </section>

      <div className="flex flex-col gap-4">
        {/* Page 1 does not depend on the URL, so it is part of the prerendered static shell. */}
        <FirstPage />
        {/* Extra pages depend on `?page=` (request data) and stream in. */}
        <Suspense fallback={<FeedFooter shown={POSTS_PER_PAGE} />}>
          <MorePages searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function FirstPage() {
  const { posts } = await getPostsPage(1);
  return <PostGrid posts={posts} />;
}

async function MorePages({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const first = await getPostsPage(1);
  const lastPage = Math.max(1, Math.ceil(first.total / POSTS_PER_PAGE));
  const page = parsePage((await searchParams).page, lastPage);

  const extra = await Promise.all(Array.from({ length: page - 1 }, (_, i) => getPostsPage(i + 2)));
  const last = extra.at(-1) ?? first;
  const shown = Math.min(page * POSTS_PER_PAGE, first.total);

  return (
    <>
      {extra.map((chunk) => (
        <PostGrid key={chunk.page} posts={chunk.posts} className="animate-enter" />
      ))}
      <FeedFooter
        shown={shown}
        total={first.total}
        nextPage={last.hasMore ? page + 1 : undefined}
      />
    </>
  );
}

function FeedFooter({
  shown,
  total,
  nextPage,
}: {
  shown: number;
  total?: number;
  nextPage?: number;
}) {
  return (
    <div className="mt-6 flex flex-col items-center gap-3">
      <p className="text-sm text-muted" role="status">
        {total ? `Showing ${shown} of ${total} posts` : " "}
      </p>
      {nextPage ? (
        <ShowMoreLink nextPage={nextPage} />
      ) : total ? (
        <p className="text-sm text-muted">You&apos;ve reached the end.</p>
      ) : (
        <div className="h-11 min-w-40 animate-pulse rounded-full bg-border" aria-hidden />
      )}
    </div>
  );
}
