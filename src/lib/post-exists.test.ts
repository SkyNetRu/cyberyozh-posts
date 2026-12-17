import { beforeEach, describe, expect, it, vi } from "vitest";

import { postExists, resetPostExists } from "./post-exists";

const list = (...ids: number[]) =>
  new Response(JSON.stringify(ids.map((id) => ({ id }))), { status: 200 });

describe("postExists", () => {
  beforeEach(() => resetPostExists());

  it("checks ids against the list, without assuming they are contiguous", async () => {
    const fetchImpl = vi.fn(async () => list(1, 2, 5));
    expect(await postExists(5, fetchImpl as typeof fetch)).toBe(true);
    expect(await postExists(3, fetchImpl as typeof fetch)).toBe(false);
    expect(await postExists(999, fetchImpl as typeof fetch)).toBe(false);
  });

  it("makes one upstream request no matter how many ids are probed", async () => {
    const fetchImpl = vi.fn(async () => list(1, 2, 3));
    await Promise.all(
      Array.from({ length: 1000 }, (_, i) => postExists(i + 1, fetchImpl as typeof fetch)),
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("refreshes after the TTL and serves the stale set meanwhile", async () => {
    let now = 0;
    const fetchImpl = vi.fn().mockResolvedValueOnce(list(1)).mockResolvedValueOnce(list(1, 2));
    const clock = () => now;

    expect(await postExists(2, fetchImpl, clock)).toBe(false);
    now += 2 * 60 * 60 * 1000;
    expect(await postExists(2, fetchImpl, clock)).toBe(false); // stale answer, refresh started
    await vi.waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(await postExists(2, fetchImpl, clock)).toBe(true);
  });

  it("fails open when the API is down and backs off before retrying", async () => {
    let now = 0;
    const failing = vi.fn(async () => {
      throw new TypeError("network down");
    });
    expect(await postExists(42, failing as typeof fetch, () => now)).toBe(true);
    expect(await postExists(43, failing as typeof fetch, () => now)).toBe(true);
    expect(failing).toHaveBeenCalledTimes(1);

    now += 31_000;
    await postExists(44, failing as typeof fetch, () => now);
    expect(failing).toHaveBeenCalledTimes(2);
  });
});
