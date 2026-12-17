import { NextResponse, type NextRequest } from "next/server";

import { postExists } from "@/lib/post-exists";
import { matchPublicPostPath } from "@/lib/routes";

/*
 * Routing is split in two layers:
 *  1. next.config.ts `rewrites` map `/post-{id}` and `/post-{id}-comments`
 *     onto the internal App Router folders (declarative, no runtime cost).
 *  2. This Proxy only guards those URLs: an id that the API does not know gets
 *     a real `404` status. Pages render with Cache Components, which commit
 *     to `200` as soon as the static shell is sent, so a `notFound()` inside
 *     the page could only produce a "soft 404" (noindex, but status 200).
 * The URL grammar itself lives in src/lib/routes.ts.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const match = matchPublicPostPath(pathname);
  if (!match) return NextResponse.next();

  // Rewrites match case-insensitively; keep a single canonical spelling.
  if (pathname !== match.canonical) {
    const url = request.nextUrl.clone();
    url.pathname = match.canonical;
    return NextResponse.redirect(url, 308);
  }

  if (await postExists(match.id)) return NextResponse.next();

  // Rewrite to a path no route handles: renders app/not-found.tsx with 404.
  return NextResponse.rewrite(new URL("/__post-not-found", request.url), { status: 404 });
}

export const config = {
  // Must be a literal (statically analysed), so it cannot reuse POST_ID_PATTERN.
  // It is only a cheap pre-filter: any case of the `post-` prefix (matchers are
  // case-sensitive); matchPublicPostPath() decides the rest.
  matcher: "/:path([pP][oO][sS][tT]-.+)",
};
