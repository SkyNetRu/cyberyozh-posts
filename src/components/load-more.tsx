"use client";

import { useRef, useState, useTransition } from "react";

import { postsPageSchema, type Post } from "@/lib/schemas";

import { PostGrid } from "./post-card";
import { primaryButtonClass, Spinner } from "./ui";

type Props = {
  /** Last page already rendered by the server (from `?page=`). */
  startPage: number;
  /** Number of posts the server already rendered. */
  startShown: number;
  total: number;
  hasMore: boolean;
};

/**
 * Appends the next 12 posts on each click: fetches exactly one page from
 * `/api/posts` and keeps the loaded chunks in client state, so the server
 * never re-sends posts that are already on screen.
 *
 * `?page=N` is mirrored into the URL with `history.replaceState` (no
 * navigation, no server render): a reload or a shared link restores the same
 * depth through the server-rendered path. The button is a real link to that
 * URL, so it still works when JavaScript is unavailable.
 */
export function LoadMore({ startPage, startShown, total, hasMore: initialHasMore }: Props) {
  const [chunks, setChunks] = useState<{ page: number; posts: Post[] }[]>([]);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  const inFlight = useRef(false);

  const page = chunks.at(-1)?.page ?? startPage;
  const shown = startShown + chunks.reduce((sum, chunk) => sum + chunk.posts.length, 0);
  const nextPage = page + 1;

  function loadMore() {
    if (inFlight.current) return; // ignore double clicks
    inFlight.current = true;
    setError(false);

    startTransition(async () => {
      try {
        const res = await fetch(`/api/posts?page=${nextPage}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = postsPageSchema.parse(await res.json());
        startTransition(() => {
          setChunks((current) => [...current, { page: data.page, posts: data.posts }]);
          setHasMore(data.hasMore);
        });
        window.history.replaceState(null, "", `/?page=${data.page}`);
      } catch {
        setError(true);
      } finally {
        inFlight.current = false;
      }
    });
  }

  return (
    <>
      {chunks.map((chunk) => (
        <PostGrid key={chunk.page} posts={chunk.posts} className="animate-enter" />
      ))}

      <div className="mt-6 flex flex-col items-center gap-3">
        <p className="text-sm text-muted" role="status">
          Showing {shown} of {total} posts
        </p>
        {error && (
          <p className="text-sm text-red-500" role="alert">
            Couldn&apos;t load more posts. Please try again.
          </p>
        )}
        {hasMore ? (
          <a
            href={`/?page=${nextPage}`}
            onClick={(event) => {
              event.preventDefault();
              loadMore();
            }}
            aria-disabled={pending || undefined}
            className={`${primaryButtonClass} min-w-40 ${pending ? "pointer-events-none opacity-70" : ""}`}
          >
            {pending && <Spinner />}
            {pending ? "Loading…" : error ? "Retry" : "Show More"}
          </a>
        ) : (
          <p className="text-sm text-muted">You&apos;ve reached the end.</p>
        )}
      </div>
    </>
  );
}
