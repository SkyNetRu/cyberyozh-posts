import { NextResponse, type NextRequest } from "next/server";

import { postExists } from "@/lib/post-exists";

/*
 * Routing is split in two layers:
 *  1. next.config.ts `rewrites` map `/post-{id}` and `/post-{id}-comments`
 *     onto the internal App Router folders (declarative, no runtime cost).
 *  2. This Proxy only guards those URLs: an id that the API does not know gets
 *     a real `404` status. Pages render with Cache Components, which commit
 *     to `200` as soon as the static shell is sent, so a `notFound()` inside
 *     the page could only produce a "soft 404" (noindex, but status 200).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const match = /^\/post-([1-9]\d{0,8})(?:-comments)?$/i.exec(pathname);
  if (!match) return NextResponse.next();

  // Rewrites match case-insensitively; keep a single canonical spelling.
  if (pathname !== pathname.toLowerCase()) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.toLowerCase();
    return NextResponse.redirect(url, 308);
  }

  if (await postExists(Number(match[1]))) return NextResponse.next();

  // Rewrite to a path no route handles: renders app/not-found.tsx with 404.
  return NextResponse.rewrite(new URL("/__post-not-found", request.url), { status: 404 });
}

export const config = {
  // Must be a literal (statically analysed). Matchers are case-sensitive, so
  // match a case-insensitive `post-` prefix and let the regex above decide.
  matcher: "/:path([pP][oO][sS][tT]-.+)",
};
