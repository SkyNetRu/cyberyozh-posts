import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import { ApiError, fetchWithRetry } from "./http";
import { commentSchema, postSchema, type Comment, type NewComment, type Post } from "./schemas";

const API_URL = (process.env.JSONPLACEHOLDER_URL ?? "https://jsonplaceholder.typicode.com").replace(
  /\/$/,
  "",
);

export const POSTS_PER_PAGE = 12;

export { ApiError };

function request(path: string, init?: RequestInit): Promise<Response> {
  return fetchWithRetry(`${API_URL}${path}`, {
    ...init,
    headers: { Accept: "application/json", ...init?.headers },
  });
}

async function parse<T>(res: Response, schema: z.ZodType<T>): Promise<T> {
  return schema.parse(await res.json());
}

export type PostsPage = {
  posts: Post[];
  page: number;
  total: number;
  hasMore: boolean;
};

/**
 * One "Show More" page of posts. JSONPlaceholder supports json-server style
 * slicing (`_start` / `_limit`) and reports the collection size in
 * `X-Total-Count`, so we never download more than we render.
 */
export async function getPostsPage(page: number): Promise<PostsPage> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");

  const start = (page - 1) * POSTS_PER_PAGE;
  const res = await request(`/posts?_start=${start}&_limit=${POSTS_PER_PAGE}`);
  const posts = await parse(res, z.array(postSchema));
  const total = Number(res.headers.get("x-total-count")) || start + posts.length;

  return { posts, page, total, hasMore: start + posts.length < total };
}

/** All posts; used for the sitemap only. */
export async function getAllPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");

  return parse(await request("/posts"), z.array(postSchema));
}

/** A single post, or `null` if it does not exist. */
export async function getPost(id: number): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts", `post-${id}`);

  try {
    return await parse(await request(`/posts/${id}`), postSchema);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getComments(postId: number): Promise<Comment[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`post-${postId}-comments`);

  return parse(await request(`/posts/${postId}/comments`), z.array(commentSchema));
}

/**
 * JSONPlaceholder accepts the POST and echoes the comment back with a fake id
 * (always 501), but does not persist it.
 */
export async function createComment(postId: number, input: NewComment): Promise<Comment> {
  const res = await request(`/posts/${postId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ ...input, postId }),
  });
  return parse(res, commentSchema);
}
