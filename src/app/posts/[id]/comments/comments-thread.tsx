"use client";

import { startTransition, useActionState, useId, useOptimistic } from "react";

import { primaryButtonClass, Spinner } from "@/components/ui";
import { useLocalComments, type LocalComment } from "@/lib/local-comments";
import type { Comment } from "@/lib/schemas";
import { newCommentSchema } from "@/lib/schemas";
import { capitalize, initials } from "@/lib/text";

import { submitComment, type CommentFormState } from "./actions";

type ThreadItem =
  | { kind: "remote"; comment: Comment }
  | { kind: "local"; comment: LocalComment; pending?: boolean };

const initialState: CommentFormState = {
  status: "idle",
  values: { name: "", email: "", body: "" },
};

export function CommentsThread({
  postId,
  initialComments,
}: {
  postId: number;
  initialComments: Comment[];
}) {
  const local = useLocalComments(postId);
  const [optimistic, addOptimistic] = useOptimistic(
    local.comments,
    (current, pending: LocalComment) => [...current, pending],
  );

  const [state, formAction, isPending] = useActionState(
    async (prev: CommentFormState, formData: FormData): Promise<CommentFormState> => {
      const draft = {
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        body: String(formData.get("body") ?? ""),
      };
      // Same schema as the server: only show an optimistic entry for input
      // the server is going to accept.
      const valid = newCommentSchema.safeParse(draft);
      if (valid.success) {
        addOptimistic({ ...valid.data, postId, localId: "pending", createdAt: Date.now() });
      }

      const result = await submitComment(postId, prev, formData);

      if (result.status === "success") {
        // Commit together with the end of the action so the optimistic
        // entry is swapped for the real one without a duplicate frame.
        startTransition(() =>
          local.add({
            localId: crypto.randomUUID(),
            postId,
            name: result.comment.name,
            email: result.comment.email,
            body: result.comment.body,
            createdAt: result.submittedAt,
          }),
        );
      }
      return result;
    },
    initialState,
  );

  const items: ThreadItem[] = [
    ...initialComments.map((comment) => ({ kind: "remote" as const, comment })),
    ...optimistic.map((comment) => ({
      kind: "local" as const,
      comment,
      pending: comment.localId === "pending",
    })),
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <section aria-labelledby="comments-heading">
        <h2 id="comments-heading" className="mb-4 text-lg font-semibold">
          {items.length} {items.length === 1 ? "comment" : "comments"}
        </h2>
        <ol className="space-y-3" data-testid="comments">
          {items.map((item) =>
            item.kind === "remote" ? (
              <CommentItem key={`r-${item.comment.id}`} {...item.comment} />
            ) : (
              <CommentItem
                key={`l-${item.comment.localId}`}
                {...item.comment}
                mine
                pending={item.pending}
                onRemove={item.pending ? undefined : () => local.remove(item.comment.localId)}
              />
            ),
          )}
        </ol>
      </section>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <CommentForm state={state} action={formAction} pending={isPending} />
      </aside>
    </div>
  );
}

function CommentItem({
  name,
  email,
  body,
  mine,
  pending,
  onRemove,
}: {
  name: string;
  email: string;
  body: string;
  mine?: boolean;
  pending?: boolean;
  onRemove?: () => void;
}) {
  return (
    <li
      className={`animate-enter rounded-xl border bg-surface p-4 ${
        mine ? "border-accent/50" : "border-border"
      } ${pending ? "opacity-60" : ""}`}
      aria-busy={pending || undefined}
    >
      <div className="mb-2 flex items-start gap-3">
        <span
          aria-hidden
          className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${
            mine ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent"
          }`}
        >
          {initials(email.split("@")[0].replace(/[._-]+/g, " "))}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{capitalize(name)}</p>
          <p className="truncate text-xs text-muted">{email.toLowerCase()}</p>
        </div>
        {mine && (
          <span className="flex items-center gap-2 text-xs text-muted">
            {pending ? (
              <>
                <Spinner className="size-3" /> Sending…
              </>
            ) : (
              <>
                <span title="JSONPlaceholder does not persist comments; this one is kept in your browser.">
                  You · saved locally
                </span>
                {onRemove && (
                  <button
                    type="button"
                    onClick={onRemove}
                    className="rounded px-1 hover:text-foreground"
                    aria-label="Delete your comment"
                  >
                    ✕
                  </button>
                )}
              </>
            )}
          </span>
        )}
      </div>
      <p className="whitespace-pre-line pl-12 text-sm leading-relaxed">{capitalize(body)}</p>
    </li>
  );
}

function CommentForm({
  state,
  action,
  pending,
}: {
  state: CommentFormState;
  action: (formData: FormData) => void;
  pending: boolean;
}) {
  const id = useId();
  const errors = state.status === "error" ? state.fieldErrors : undefined;

  const field = (name: keyof CommentFormState["values"]) => ({
    id: `${id}-${name}`,
    name,
    defaultValue: state.values[name],
    "aria-invalid": errors?.[name] ? true : undefined,
    "aria-describedby": errors?.[name] ? `${id}-${name}-error` : undefined,
    className:
      "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30 aria-invalid:border-red-500",
  });

  const error = (name: keyof CommentFormState["values"]) =>
    errors?.[name]?.[0] && (
      <p id={`${id}-${name}-error`} className="mt-1 text-xs text-red-500">
        {errors[name][0]}
      </p>
    );

  return (
    // React resets the form after the action; inputs fall back to
    // `defaultValue`, i.e. what the action returned in `state.values`:
    // everything on error, name/email (but not the text) on success.
    <form
      action={action}
      noValidate
      className="space-y-4 rounded-xl border border-border bg-surface p-5"
    >
      <h2 className="font-semibold">Leave a comment</h2>
      <div>
        <label htmlFor={`${id}-name`} className="mb-1 block text-sm font-medium">
          Name
        </label>
        <input {...field("name")} autoComplete="name" required minLength={2} maxLength={80} />
        {error("name")}
      </div>
      <div>
        <label htmlFor={`${id}-email`} className="mb-1 block text-sm font-medium">
          Email
        </label>
        <input {...field("email")} type="email" autoComplete="email" required />
        {error("email")}
      </div>
      <div>
        <label htmlFor={`${id}-body`} className="mb-1 block text-sm font-medium">
          Comment
        </label>
        <textarea {...field("body")} rows={5} required minLength={3} maxLength={2000} />
        {error("body")}
      </div>

      <button type="submit" disabled={pending} className={`${primaryButtonClass} w-full`}>
        {pending && <Spinner />}
        {pending ? "Posting…" : "Post comment"}
      </button>

      <p role="status" aria-live="polite" className="text-xs">
        {state.status === "error" && state.message && (
          <span className="text-red-500">{state.message}</span>
        )}
        {state.status === "success" && (
          <span className="text-accent">Your comment was posted.</span>
        )}
      </p>
    </form>
  );
}
