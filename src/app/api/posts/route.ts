import { getPostsPage } from "@/lib/api";
import { parsePage } from "@/lib/text";

/**
 * GET /api/posts?page=N — one 12-post page for the "Show More" button.
 * A GET Route Handler (rather than a Server Function) because this is a read:
 * it is idempotent, cacheable by browsers/CDNs and can run in parallel.
 */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("page") ?? undefined;
  const page = parsePage(raw, Number.MAX_SAFE_INTEGER);
  if (String(page) !== raw) {
    return Response.json({ error: "`page` must be a positive integer" }, { status: 400 });
  }

  const data = await getPostsPage(page);
  return Response.json(data, {
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
