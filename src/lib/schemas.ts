import { z } from "zod";

/*
 * Runtime schemas for everything crossing a trust boundary: responses from
 * JSONPlaceholder and user input from the comment form. Types are inferred
 * from the schemas so the two can never drift apart.
 */

export const postSchema = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive(),
  title: z.string(),
  body: z.string(),
});

export const commentSchema = z.object({
  id: z.number().int().positive(),
  // The POST endpoint echoes `postId` back as a string taken from the URL.
  postId: z.coerce.number().int().positive(),
  name: z.string(),
  email: z.string(),
  body: z.string(),
});

/** Response of our own `GET /api/posts?page=N` (validated on the client). */
export const postsPageSchema = z.object({
  posts: z.array(postSchema),
  page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  hasMore: z.boolean(),
});

export type Post = z.infer<typeof postSchema>;
export type PostsPage = z.infer<typeof postsPageSchema>;
export type Comment = z.infer<typeof commentSchema>;

export const newCommentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be at most 80 characters"),
  email: z.email("Enter a valid email address").trim().max(254),
  body: z
    .string()
    .trim()
    .min(3, "Comment must be at least 3 characters")
    .max(2000, "Comment must be at most 2000 characters"),
});

export type NewComment = z.infer<typeof newCommentSchema>;
