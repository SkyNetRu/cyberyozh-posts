"use server";

import { z } from "zod";

import { createComment } from "@/lib/api";
import type { Comment } from "@/lib/schemas";
import { newCommentSchema } from "@/lib/schemas";

export type CommentFormValues = { name: string; email: string; body: string };

export type CommentFormState =
  | { status: "idle"; values: CommentFormValues }
  | {
      status: "error";
      values: CommentFormValues;
      message?: string;
      fieldErrors?: Partial<Record<keyof CommentFormValues, string[]>>;
    }
  | { status: "success"; values: CommentFormValues; comment: Comment; submittedAt: number };

const postIdSchema = z.number().int().positive().max(1e9);

/**
 * Server Function behind the comment form. Validates on the server (the
 * client-side constraints are only a UX nicety), then forwards to
 * JSONPlaceholder. Field values are returned on error so the form keeps them.
 */
export async function submitComment(
  postId: number,
  _prev: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  const values: CommentFormValues = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    body: String(formData.get("body") ?? ""),
  };

  if (!postIdSchema.safeParse(postId).success) {
    return { status: "error", values, message: "Unknown post." };
  }

  const parsed = newCommentSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      values,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const comment = await createComment(postId, parsed.data);
    return {
      status: "success",
      values: { name: parsed.data.name, email: parsed.data.email, body: "" },
      comment,
      submittedAt: Date.now(),
    };
  } catch (error) {
    console.error("Failed to create comment", error);
    return { status: "error", values, message: "Could not post your comment. Please try again." };
  }
}
