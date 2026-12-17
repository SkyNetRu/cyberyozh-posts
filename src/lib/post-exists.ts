/*
 * Cheap existence check for the Proxy (runs before rendering, so it can still
 * answer with a real 404 status — once a Cache Components page starts
 * streaming its static shell the status is locked to 200).
 *
 * Results are memoised in-process with a TTL and concurrent lookups for the
 * same id share one request. On network failure we fail open and let the page
 * render (it has its own not-found / error handling).
 */

const API_URL = (process.env.JSONPLACEHOLDER_URL ?? "https://jsonplaceholder.typicode.com").replace(
  /\/$/,
  "",
);

const FOUND_TTL_MS = 60 * 60 * 1000;
const MISSING_TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 5_000;

type Entry = { exists: boolean; expires: number };

const cache = new Map<number, Entry>();
const inFlight = new Map<number, Promise<boolean>>();

export async function postExists(
  id: number,
  fetchImpl: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<boolean> {
  const hit = cache.get(id);
  if (hit && hit.expires > now()) return hit.exists;

  let pending = inFlight.get(id);
  if (!pending) {
    pending = lookup(id, fetchImpl, now).finally(() => inFlight.delete(id));
    inFlight.set(id, pending);
  }
  return pending;
}

async function lookup(id: number, fetchImpl: typeof fetch, now: () => number): Promise<boolean> {
  try {
    const res = await fetchImpl(`${API_URL}/posts/${id}`, {
      signal: AbortSignal.timeout(5_000),
    });
    if (res.status === 404) return remember(id, false, now);
    if (res.ok) return remember(id, true, now);
    return true; // 5xx etc.: unknown, don't cache, fail open
  } catch {
    return true;
  }
}

function remember(id: number, exists: boolean, now: () => number): boolean {
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(id, { exists, expires: now() + (exists ? FOUND_TTL_MS : MISSING_TTL_MS) });
  return exists;
}

/** Test helper. */
export function clearPostExistsCache() {
  cache.clear();
  inFlight.clear();
}
