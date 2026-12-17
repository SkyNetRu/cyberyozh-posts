import Link from "next/link";

import { routes } from "@/lib/routes";
import type { Post } from "@/lib/schemas";
import { capitalize, toSnippet } from "@/lib/text";

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg hover:shadow-accent/5">
      <span className="mb-3 font-mono text-xs text-muted">#{post.id}</span>
      <h2 className="mb-2 line-clamp-2 font-semibold leading-snug">
        <Link
          href={routes.post(post.id)}
          className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-accent"
        >
          {capitalize(post.title)}
        </Link>
      </h2>
      <p className="flex-1 text-sm leading-relaxed text-muted">{toSnippet(post.body)}</p>
      <span
        aria-hidden
        className="mt-4 text-sm font-medium text-accent opacity-0 transition group-hover:opacity-100"
      >
        Read post →
      </span>
    </article>
  );
}

export function PostGrid({ posts, className = "" }: { posts: Post[]; className?: string }) {
  return (
    <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className}`}>
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  );
}

export function PostGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="h-44 animate-pulse rounded-xl border border-border bg-surface p-5">
          <div className="mb-4 h-3 w-8 rounded bg-border" />
          <div className="mb-2 h-4 w-4/5 rounded bg-border" />
          <div className="mb-5 h-4 w-3/5 rounded bg-border" />
          <div className="mb-2 h-3 w-full rounded bg-border/70" />
          <div className="h-3 w-2/3 rounded bg-border/70" />
        </li>
      ))}
    </ul>
  );
}
