import { beforeEach, describe, expect, it, vi } from "vitest";

import { clearPostExistsCache, postExists } from "./post-exists";

const response = (status: number) => new Response("{}", { status });

describe("postExists", () => {
  beforeEach(() => clearPostExistsCache());

  it("maps 200 / 404 to true / false", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) =>
      response(String(url).endsWith("/1") ? 200 : 404),
    );
    expect(await postExists(1, fetchImpl as typeof fetch)).toBe(true);
    expect(await postExists(999, fetchImpl as typeof fetch)).toBe(false);
  });

  it("caches results and dedupes concurrent lookups", async () => {
    const fetchImpl = vi.fn(async () => response(200));
    await Promise.all([1, 2, 3].map(() => postExists(5, fetchImpl as typeof fetch)));
    await postExists(5, fetchImpl as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("expires negative results", async () => {
    let now = 0;
    const fetchImpl = vi.fn(async () => response(404));
    await postExists(7, fetchImpl as typeof fetch, () => now);
    now += 6 * 60 * 1000;
    await postExists(7, fetchImpl as typeof fetch, () => now);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("fails open on network errors and 5xx without caching", async () => {
    const failing = vi.fn(async () => {
      throw new TypeError("network down");
    });
    expect(await postExists(8, failing as typeof fetch)).toBe(true);

    const flaky = vi.fn(async () => response(503));
    expect(await postExists(8, flaky as typeof fetch)).toBe(true);
    expect(await postExists(8, flaky as typeof fetch)).toBe(true);
    expect(flaky).toHaveBeenCalledTimes(2);
  });
});
