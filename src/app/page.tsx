import { Suspense } from "react";

import { PostGrid } from "@/components/post-card";
import { LoadMore } from "@/components/load-more";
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
        {/* Depends on `?page=` (request data), so it streams in after the shell. */}
        <Suspense fallback={<FeedFooterSkeleton />}>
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

  // Only on a fresh load of `/?page=N` (reload, shared link, no JS): render the
  // requested depth on the server. Further pages are appended on the client.
  const extra = await Promise.all(Array.from({ length: page - 1 }, (_, i) => getPostsPage(i + 2)));
  const last = extra.at(-1) ?? first;
  const shown = first.posts.length + extra.reduce((sum, chunk) => sum + chunk.posts.length, 0);

  return (
    <>
      {extra.map((chunk) => (
        <PostGrid key={chunk.page} posts={chunk.posts} />
      ))}
      <LoadMore startPage={page} startShown={shown} total={first.total} hasMore={last.hasMore} />
    </>
  );
}

function FeedFooterSkeleton() {
  return (
    <div className="mt-6 flex flex-col items-center gap-3" aria-hidden>
      <div className="h-5 w-40 animate-pulse rounded bg-border" />
      <div className="h-11 w-40 animate-pulse rounded-full bg-border" />
    </div>
  );
}
