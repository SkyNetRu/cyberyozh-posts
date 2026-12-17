"use client";

import { useCallback, useSyncExternalStore } from "react";
import { z } from "zod";

/*
 * JSONPlaceholder answers POST requests but never stores anything, so a
 * reload would silently drop the user's comment. We keep the comments the
 * user posted in localStorage (per post) and merge them into the thread.
 * `useSyncExternalStore` keeps SSR/hydration consistent (empty on the server)
 * and syncs between tabs through the `storage` event.
 */

const localCommentSchema = z.object({
  localId: z.string(),
  postId: z.number(),
  name: z.string(),
  email: z.string(),
  body: z.string(),
  createdAt: z.number(),
});

export type LocalComment = z.infer<typeof localCommentSchema>;

const EMPTY: LocalComment[] = [];
const listeners = new Set<() => void>();
const snapshots = new Map<string, { raw: string | null; value: LocalComment[] }>();

const storageKey = (postId: number) => `comments:post-${postId}`;

function read(postId: number): LocalComment[] {
  const key = storageKey(postId);
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}

  // Snapshots must be referentially stable between calls if nothing changed.
  const cached = snapshots.get(key);
  if (cached && cached.raw === raw) return cached.value;

  let value = EMPTY;
  if (raw) {
    const parsed = z.array(localCommentSchema).safeParse(safeJson(raw));
    if (parsed.success) value = parsed.data;
  }
  snapshots.set(key, { raw, value });
  return value;
}

function write(postId: number, comments: LocalComment[]) {
  try {
    if (comments.length) localStorage.setItem(storageKey(postId), JSON.stringify(comments));
    else localStorage.removeItem(storageKey(postId));
  } catch {}
  listeners.forEach((listener) => listener());
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useLocalComments(postId: number) {
  const comments = useSyncExternalStore(
    subscribe,
    () => read(postId),
    () => EMPTY,
  );

  const add = useCallback(
    (comment: LocalComment) => write(postId, [...read(postId), comment]),
    [postId],
  );
  const remove = useCallback(
    (localId: string) =>
      write(
        postId,
        read(postId).filter((c) => c.localId !== localId),
      ),
    [postId],
  );

  return { comments, add, remove };
}
