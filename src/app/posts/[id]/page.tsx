import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BackLink, primaryButtonClass, secondaryButtonClass } from "@/components/ui";
import { getAllPosts, getComments, getPost, getPostsPage } from "@/lib/api";
import { parsePostId, routes } from "@/lib/routes";
import { capitalize, readingTimeMinutes, toParagraphs, toSnippet } from "@/lib/text";

/*
 * Internal route. Public URL: /post-{id} (see src/lib/routes.ts).
 * The posts linked from the first page of the feed are prerendered at build
 * time; any other id is rendered on first request and then cached (ISR).
 */
export async function generateStaticParams() {
  const { posts } = await getPostsPage(1);
  return posts.map((post) => ({ id: String(post.id) }));
}

export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  const id = parsePostId((await params).id);
  const post = id ? await getPost(id) : null;
  if (!id || !post) return { title: "Post not found" };

  const title = capitalize(post.title);
  const description = toSnippet(post.body, 155);
  return {
    title,
    description,
    alternates: { canonical: routes.post(id) },
    openGraph: { type: "article", title, description, url: routes.post(id) },
  };
}

export default function PostPage({ params }: PageProps<"/posts/[id]">) {
  return (
    <>
      <BackLink href={routes.home}>All posts</BackLink>
      <Suspense fallback={<PostSkeleton />}>
        <PostArticle params={params} />
      </Suspense>
    </>
  );
}

async function PostArticle({ params }: Pick<PageProps<"/posts/[id]">, "params">) {
  const id = parsePostId((await params).id);
  if (!id) notFound();
  const post = await getPost(id);
  if (!post) notFound();

  const paragraphs = toParagraphs(post.body);

  return (
    <article className="mx-auto max-w-2xl">
      <header className="mb-8">
        <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted">
          <span>Post #{post.id}</span>
          <span aria-hidden>·</span>
          <span>Author #{post.userId}</span>
          <span aria-hidden>·</span>
          <span>{readingTimeMinutes(post.body)} min read</span>
        </p>
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {capitalize(post.title)}
        </h1>
      </header>

      <div className="space-y-5 text-lg leading-relaxed">
        {paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}.</p>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-border pt-8">
        <Link href={routes.postComments(post.id)} className={primaryButtonClass}>
          View comments
          <Suspense fallback={null}>
            <CommentCount postId={post.id} />
          </Suspense>
        </Link>
        <PostPager id={post.id} />
      </div>
    </article>
  );
}

async function CommentCount({ postId }: { postId: number }) {
  const comments = await getComments(postId);
  return (
    <span className="rounded-full bg-accent-foreground/15 px-2 py-0.5 text-xs tabular-nums">
      {comments.length}
    </span>
  );
}

/** Prev/next by position in the post list: ids are not assumed to be contiguous. */
async function PostPager({ id }: { id: number }) {
  const posts = await getAllPosts();
  const index = posts.findIndex((post) => post.id === id);
  const prev = index > 0 ? posts[index - 1] : undefined;
  const next = index >= 0 ? posts[index + 1] : undefined;

  return (
    <nav aria-label="Post navigation" className="ml-auto flex gap-2">
      {prev && (
        <Link
          href={routes.post(prev.id)}
          className={secondaryButtonClass}
          aria-label="Previous post"
        >
          ←
        </Link>
      )}
      {next && (
        <Link href={routes.post(next.id)} className={secondaryButtonClass} aria-label="Next post">
          →
        </Link>
      )}
    </nav>
  );
}

function PostSkeleton() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse" aria-busy aria-label="Loading post">
      <div className="mb-4 h-3 w-48 rounded bg-border" />
      <div className="mb-3 h-9 w-full rounded bg-border" />
      <div className="mb-10 h-9 w-2/3 rounded bg-border" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="mb-3 h-5 w-full rounded bg-border/70" />
      ))}
    </div>
  );
}
