import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BackLink } from "@/components/ui";
import { getComments, getPost, getPostsPage } from "@/lib/api";
import { parsePostId, routes } from "@/lib/routes";
import { capitalize } from "@/lib/text";

import { CommentsThread } from "./comments-thread";

/* Internal route. Public URL: /post-{id}-comments (see src/lib/routes.ts). */
export async function generateStaticParams() {
  const { posts } = await getPostsPage(1);
  return posts.map((post) => ({ id: String(post.id) }));
}

export async function generateMetadata({
  params,
}: PageProps<"/posts/[id]/comments">): Promise<Metadata> {
  const id = parsePostId((await params).id);
  const post = id ? await getPost(id) : null;
  if (!id || !post) return { title: "Post not found" };

  return {
    title: `Comments: ${capitalize(post.title)}`,
    description: `Discussion of post #${id}.`,
    alternates: { canonical: routes.postComments(id) },
  };
}

export default function CommentsPage({ params }: PageProps<"/posts/[id]/comments">) {
  return (
    <Suspense fallback={<CommentsSkeleton />}>
      <Comments params={params} />
    </Suspense>
  );
}

async function Comments({ params }: Pick<PageProps<"/posts/[id]/comments">, "params">) {
  const id = parsePostId((await params).id);
  if (!id) notFound();
  const [post, comments] = await Promise.all([getPost(id), getComments(id)]);
  if (!post) notFound();

  return (
    <>
      <BackLink href={routes.post(id)}>Back to post</BackLink>
      <header className="mb-8">
        <p className="mb-2 font-mono text-xs uppercase tracking-widest text-accent">Discussion</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          <Link href={routes.post(id)} className="hover:underline hover:underline-offset-4">
            {capitalize(post.title)}
          </Link>
        </h1>
      </header>
      <CommentsThread postId={id} initialComments={comments} />
    </>
  );
}

function CommentsSkeleton() {
  return (
    <div className="animate-pulse" aria-busy aria-label="Loading comments">
      <div className="mb-8 h-4 w-28 rounded bg-border" />
      <div className="mb-10 h-8 w-2/3 rounded bg-border" />
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="h-28 rounded-xl border border-border bg-surface" />
          ))}
        </div>
        <div className="h-96 rounded-xl border border-border bg-surface" />
      </div>
    </div>
  );
}
