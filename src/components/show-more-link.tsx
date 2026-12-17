"use client";

import type { Route } from "next";
import Link, { useLinkStatus } from "next/link";

import { Spinner } from "./ui";

function Label() {
  const { pending } = useLinkStatus();
  return (
    <>
      {pending && <Spinner />}
      <span>{pending ? "Loading…" : "Show More"}</span>
    </>
  );
}

/**
 * "Show More" is a plain link to `/?page=N+1`: it works without JavaScript,
 * the loaded depth is shareable and survives reloads / back navigation.
 * With JS it is a soft navigation that keeps scroll position and only
 * streams the new chunk (the previous ones come from the data cache).
 */
export function ShowMoreLink({ nextPage }: { nextPage: number }) {
  return (
    <Link
      href={`/?page=${nextPage}` as Route}
      scroll={false}
      replace
      prefetch={false}
      className="inline-flex h-11 min-w-40 items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-accent-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Label />
    </Link>
  );
}
