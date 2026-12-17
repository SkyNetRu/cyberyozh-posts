import { describe, expect, it, vi } from "vitest";

import { ApiError, fetchWithRetry } from "./http";

const ok = () => new Response("{}", { status: 200 });
const status = (code: number) => new Response("{}", { status: code });
const sleep = vi.fn(async () => {});

describe("fetchWithRetry", () => {
  it("retries GET on network errors and transient statuses", async () => {
    const fetchImpl = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("ECONNRESET"))
      .mockResolvedValueOnce(status(503))
      .mockResolvedValueOnce(ok());

    const res = await fetchWithRetry("https://api.test/x", { fetchImpl, sleep });
    expect(res.status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("fails fast on 404 with an ApiError", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(status(404));
    await expect(fetchWithRetry("https://api.test/x", { fetchImpl, sleep })).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("gives up after the configured attempts", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("down"));
    await expect(
      fetchWithRetry("https://api.test/x", { fetchImpl, sleep, attempts: 4 }),
    ).rejects.toThrow("down");
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it("never retries POST (no duplicate comments)", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(status(503));
    await expect(
      fetchWithRetry("https://api.test/x", { method: "POST", fetchImpl, sleep }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
