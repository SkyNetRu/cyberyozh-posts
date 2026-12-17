import type { Route } from "next";

/**
 * Single source of truth for the public URL scheme.
 *
 * The spec requires URLs like `/post-42` and `/post-42-comments`. App Router
 * cannot express these with the file system: a dynamic segment must occupy a
 * whole path segment (`[id]`), so `post-[id]` is not a valid folder name and
 * `[slug]` would swallow every top-level URL.
 *
 * So the pages live at conventional internal paths (`/posts/[id]`,
 * `/posts/[id]/comments`) and `next.config.ts` maps the public URLs onto them
 * with `rewrites` (URL stays as typed) plus `redirects` from the internal paths
 * back to the public ones (one canonical URL per page, no duplicate content).
 * The patterns below are consumed by both `next.config.ts` and the app code.
 */

/** Positive integer without leading zeros: `/post-01` must not duplicate `/post-1`. */
export const POST_ID_PATTERN = "[1-9]\\d{0,8}";

const POST_ID_RE = new RegExp(`^${POST_ID_PATTERN}$`);

export const routes = {
  home: "/" as Route,
  post: (id: number) => `/post-${id}` as Route,
  postComments: (id: number) => `/post-${id}-comments` as Route,
};

/** Public URL -> internal file-system route. Used by `rewrites()`. */
export const publicToInternal = [
  {
    source: `/post-:id(${POST_ID_PATTERN})-comments`,
    destination: "/posts/:id/comments",
  },
  {
    source: `/post-:id(${POST_ID_PATTERN})`,
    destination: "/posts/:id",
  },
];

/** Internal file-system route -> public URL. Used by `redirects()`. */
export const internalToPublic = [
  {
    source: `/posts/:id(${POST_ID_PATTERN})/comments`,
    destination: "/post-:id-comments",
    permanent: true,
  },
  {
    source: `/posts/:id(${POST_ID_PATTERN})`,
    destination: "/post-:id",
    permanent: true,
  },
];

/** Parses a route param into a post id, or `null` if it is not a valid one. */
export function parsePostId(raw: string | undefined): number | null {
  if (!raw || !POST_ID_RE.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}
