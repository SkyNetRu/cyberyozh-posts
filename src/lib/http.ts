export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type RequestOptions = RequestInit & {
  /** Total attempts for idempotent requests. Non-GET requests are never retried. */
  attempts?: number;
  timeoutMs?: number;
  baseDelayMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
};

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * `fetch` with a per-attempt timeout and, for GET/HEAD, retries with
 * exponential backoff + jitter on network errors, timeouts and transient
 * statuses. 4xx (except 408/425/429) fail fast. POST is never retried so a
 * comment cannot be submitted twice.
 */
export async function fetchWithRetry(url: string, options: RequestOptions = {}): Promise<Response> {
  const {
    attempts = 3,
    timeoutMs = 10_000,
    baseDelayMs = 300,
    fetchImpl = fetch,
    sleep = defaultSleep,
    ...init
  } = options;

  const method = (init.method ?? "GET").toUpperCase();
  const maxAttempts = method === "GET" || method === "HEAD" ? Math.max(1, attempts) : 1;

  for (let attempt = 1; ; attempt++) {
    const isLast = attempt >= maxAttempts;
    try {
      const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return res;
      if (isLast || !RETRYABLE_STATUS.has(res.status)) {
        throw new ApiError(`${method} ${url} failed with ${res.status}`, res.status);
      }
    } catch (error) {
      if (error instanceof ApiError || isLast) throw error;
      // network error / timeout: fall through to retry
    }
    await sleep(baseDelayMs * 2 ** (attempt - 1) * (1 + Math.random() * 0.25));
  }
}
