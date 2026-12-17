/*
 * Existence check for the Proxy (runs before rendering, so it can still answer
 * with a real 404 status — once a Cache Components page starts streaming its
 * static shell the status is locked to 200).
 *
 * The Proxy must stay cheap and must not let visitors drive traffic to the
 * upstream API: probing /post-1 … /post-1000000 must not cause a million
 * requests. So instead of looking ids up one by one we keep the set of all
 * post ids (one `GET /posts`, ~27 KB) in memory and refresh it on a TTL.
 * Concurrent refreshes share one request. If the API is unreachable we fail
 * open and let the page handle it (it has its own not-found/error states).
 * No assumption is made that ids are contiguous.
 */

const API_URL = (process.env.JSONPLACEHOLDER_URL ?? "https://jsonplaceholder.typicode.com").replace(
  /\/$/,
  "",
);

const TTL_MS = 60 * 60 * 1000;
/** After a failed refresh, wait before trying again (don't hammer a down API). */
const RETRY_AFTER_MS = 30 * 1000;

type State = { ids: Set<number> | null; expires: number; pending: Promise<void> | null };

const state: State = { ids: null, expires: 0, pending: null };

export async function postExists(
  id: number,
  fetchImpl: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<boolean> {
  // `expires` also acts as the back-off deadline after a failed refresh.
  if (state.expires <= now()) {
    state.pending ??= refresh(fetchImpl, now).finally(() => {
      state.pending = null;
    });
    // Serve a stale set while refreshing; only wait when we have nothing.
    if (!state.ids) await state.pending;
  }
  return state.ids ? state.ids.has(id) : true; // fail open
}

async function refresh(fetchImpl: typeof fetch, now: () => number): Promise<void> {
  try {
    const res = await fetchImpl(`${API_URL}/posts`, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const posts: unknown = await res.json();
    if (!Array.isArray(posts)) throw new Error("Unexpected response");
    state.ids = new Set(
      posts.map((post) => (post as { id?: unknown }).id).filter(Number.isInteger) as number[],
    );
    state.expires = now() + TTL_MS;
  } catch {
    state.expires = now() + RETRY_AFTER_MS;
  }
}

/** Test helper. */
export function resetPostExists() {
  state.ids = null;
  state.expires = 0;
  state.pending = null;
}
