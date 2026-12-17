# Placeholder Posts — test assignment for CyberYozh

A Next.js **16.5** (App Router, TypeScript, React 19.3) site on top of
[JSONPlaceholder](https://jsonplaceholder.typicode.com/).

| URL                   | Page                                                            |
| --------------------- | --------------------------------------------------------------- |
| `/`                   | 12 posts with snippets, **Show More** loads the next 12         |
| `/post-{id}`          | Full post + button to the comments (with a live comment count)  |
| `/post-{id}-comments` | Comments + form; a new comment appears in the list after submit |

API endpoints used: `GET /posts` (sliced with `_start`/`_limit`), `GET /posts/{id}`,
`GET /posts/{id}/comments`, `POST /posts/{id}/comments`.

## Quick start

```bash
# Docker
docker compose up --build          # → http://localhost:3000
# or
docker build -t cyberyozh-posts . && docker run --rm -p 3000:3000 cyberyozh-posts

# Local (Node ≥ 20.9)
npm ci
npm run dev                        # dev server
npm run build && npm start         # production (standalone server, same as Docker)
```

> The build prerenders the feed and the first 12 posts with data from JSONPlaceholder, so
> `docker build` needs network access (GETs are retried with backoff). This is a deliberate
> trade-off: instant first loads in exchange for a build-time dependency. If builds must work
> offline, drop `generateStaticParams` and everything renders on first request instead.

| Script              | What it does                                                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`          | Vitest: routing through Next's own matcher, API retries, Proxy cache, validation; component tests (Testing Library + jsdom) for the comments thread and Show More |
| `npm run test:e2e`  | Playwright E2E against a production build (`E2E_CHANNEL=chrome` uses local Chrome; `E2E_BASE_URL=…` targets a running instance, e.g. the container)               |
| `npm run lint`      | ESLint (`eslint-config-next`)                                                                                                                                     |
| `npm run typecheck` | Generates route types and runs `tsc`                                                                                                                              |
| `npm run format`    | Prettier                                                                                                                                                          |

Env vars (all optional): `JSONPLACEHOLDER_URL` (API base), `SITE_URL` (absolute URLs for
metadata/sitemap), `PORT`.

## The routing nuance

`/post-1` and `/post-1-comments` cannot be expressed with App Router folders: a dynamic
segment must be the **whole** segment (`[id]`), so `post-[id]` is not a valid folder, and a
catch-all `app/[slug]` would capture every top-level URL and push parsing into the page.

Solution — declarative routing plus a thin runtime guard, with the URL grammar defined once
in `src/lib/routes.ts`:

1. **`rewrites` in `next.config.ts`** map the public URLs onto ordinary internal routes:
   `/post-:id([1-9]\d{0,8})` → `/posts/[id]`, `/post-:id(...)-comments` → `/posts/[id]/comments`.
   The address bar keeps the public URL, client-side `<Link>` navigation works through the
   rewrite, and each page keeps its own `generateStaticParams` / `generateMetadata` / Suspense
   boundaries. The id regex rejects `post-0`, `post-01` (no duplicate URLs) and `post-abc`.
2. **`redirects`** send the internal paths (`/posts/5`, `/posts/5/comments`) back to the public
   ones with `308`, so every page has exactly one canonical URL (also set via
   `alternates.canonical`).
3. **`src/proxy.ts`** (Next 16's replacement for middleware) handles what a static table
   cannot:
   - **real 404 status** for ids that don't exist (`/post-999`). With Cache Components the
     prerendered shell is sent immediately, which commits the response to `200`; a
     `notFound()` inside the page would only give a "soft 404" (`noindex`, status 200). The
     Proxy runs before rendering and checks the id against an in-memory set of all post ids
     (one `GET /posts`, refreshed hourly, stale-while-revalidate, back-off and fail-open when
     the API is down). Probing `/post-1 … /post-1000000` costs one upstream request, not a
     million. Unknown ids are rewritten to the not-found page with `404`;
   - **case normalisation**: rewrites match case-insensitively, so `/POST-5` is `308`-redirected
     to `/post-5`.

All links are built with `routes.post(id)` / `routes.postComments(id)` (typed as `Route`;
`typedRoutes` is on). The Proxy uses `matchPublicPostPath()` from the same file; its
`matcher` is only a literal prefilter (matchers must be static). `routes.test.ts` runs the
rewrite/redirect tables through Next's own `getPathMatch` and checks that the Proxy and the
rewrites agree; E2E tests cover redirects, 404s and navigation.

## Rendering and data

- **Cache Components + Partial Prefetching** (`cacheComponents`, `partialPrefetching`).
  Data functions in `src/lib/api.ts` use `"use cache"` with `cacheLife` / `cacheTag`
  (posts: hours, comments: minutes). Every response is validated with **zod**.
  GET requests have a per-attempt timeout and retry with exponential backoff + jitter on
  network errors / 408 / 429 / 5xx (`src/lib/http.ts`); POST is never retried, so a comment
  can't be submitted twice.
- **Home.** Page 1 doesn't depend on the URL, so it's in the prerendered static shell (the
  HTML contains the first 12 posts). **Show More** fetches exactly one page (~3 KB) from
  `GET /api/posts?page=N` (a cacheable Route Handler: a read, so not a Server Function),
  validates it with zod and appends it to client state:
  - `?page=N` is mirrored with `history.replaceState` (no navigation, no server render), so a
    reload or a shared link restores the same depth through the server-rendered path;
  - the button is a real `<a href="/?page=N">`, so it also works without JavaScript;
  - pending state, error with retry, double clicks ignored; the counter has `role="status"`;
  - each 12-post page is its own cached upstream request (`_start`/`_limit`), the total comes
    from `X-Total-Count`.
- **Post / comments pages.** `generateStaticParams` prerenders the posts from the first feed
  page at build time; other ids are rendered on first request and cached (ISR with Cache
  Components). Params are awaited inside `<Suspense>` with skeleton fallbacks, so unknown ids
  still get an instant App Shell. The comment count on the post page streams separately.
  Prev/next navigation uses real neighbours from the post list (ids aren't assumed to be
  contiguous).
- **Comments form.** A Server Function (`actions.ts`) validated with the same zod schema on the
  server and the client; `useActionState` for pending/errors (field values are preserved on
  error), `useOptimistic` shows the comment immediately with a "Sending…" state.
  JSONPlaceholder accepts POSTs but **doesn't persist** them (and always returns `id: 501`,
  with `postId` as a string — handled), so the user's own comments are also kept in
  `localStorage` per post via `useSyncExternalStore` (no hydration mismatch, syncs between
  tabs) and can be deleted. They are marked "saved locally".

## Other details

- Dark/light theme without a flash (inline script before paint, OS preference by default).
- Geist fonts are self-hosted from the `geist` package (`next/font/local`), so the build doesn't
  depend on Google Fonts being reachable.
- `error.tsx` with retry, custom `not-found.tsx`, per-page metadata + Open Graph,
  `sitemap.xml`, `robots.txt`, security headers, `poweredByHeader: false`.
- Accessibility: skip link, labelled form with `aria-invalid` / `aria-describedby`,
  `aria-live` status messages, visible focus styles, `prefers-reduced-motion`.
- **Docker:** multi-stage (`deps` → `builder` → `runner`), `output: "standalone"` (a
  `postbuild` step copies static assets into it, so `npm start` runs the same server as the
  container), non-root user, npm and Next build cache mounts, `HEALTHCHECK`, `.dockerignore`,
  `docker-compose.yml`.
- **CI** (`.github/workflows/ci.yml`): format, lint, typecheck, unit/component tests;
  Playwright E2E against the production build; Docker image build + container smoke test
  (200 on post pages, real 404 on a missing post).

## Structure

```
src/
  proxy.ts                       real 404s + case normalisation for /post-* URLs
  app/
    page.tsx                     /             feed (server-rendered depth from ?page=)
    api/posts/route.ts           GET /api/posts?page=N  one page for Show More
    posts/[id]/page.tsx          /post-{id}            (via rewrite)
    posts/[id]/comments/         /post-{id}-comments   (via rewrite)
      page.tsx, comments-thread.tsx (client), actions.ts (Server Function)
    layout.tsx, error.tsx, not-found.tsx, sitemap.ts, robots.ts
  components/                    UI: cards, Show More (load-more.tsx), header, theme toggle
  lib/
    routes.ts                    URL scheme: builders, rewrite/redirect tables, id parsing
    api.ts                       typed, cached JSONPlaceholder client (server-only)
    schemas.ts                   zod schemas → TS types
    http.ts                      fetch with timeout + retries for idempotent requests
    post-exists.ts               cached id set used by the Proxy
    local-comments.ts            localStorage store for the user's own comments
    text.ts                      snippets, paragraphs, paging helpers
e2e/                             Playwright tests
scripts/prepare-standalone.mjs   postbuild: static assets into the standalone bundle
```

`AGENTS.md` is generated by Next.js itself (`next dev` re-creates it) for AI coding agents.
