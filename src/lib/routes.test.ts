// Next's own matcher (the one it applies to `rewrites`/`redirects` sources), so
// these tests exercise the real pattern semantics, not a re-implementation.
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";

import {
  internalToPublic,
  matchPublicPostPath,
  parsePostId,
  publicToInternal,
  routes,
} from "./routes";

/** First matching rule wins, like Next. Destinations only use `:id`. */
function resolve(path: string, rules: { source: string; destination: string }[]) {
  for (const rule of rules) {
    const params = getPathMatch(rule.source)(path);
    if (params) return rule.destination.replace(":id", String(params.id));
  }
  return null;
}

describe("rewrites (public -> internal)", () => {
  it.each([
    ["/post-1", "/posts/1"],
    ["/post-100", "/posts/100"],
    ["/post-42-comments", "/posts/42/comments"],
    ["/post-42/", "/posts/42"], // Next matchers allow a trailing slash
  ])("%s -> %s", (from, to) => {
    expect(resolve(from, publicToInternal)).toBe(to);
  });

  it.each([
    "/post-0",
    "/post-01",
    "/post-abc",
    "/post-",
    "/post-1-comment",
    "/posts-1",
    "/post-1/x",
  ])("does not rewrite %s", (path) => {
    expect(resolve(path, publicToInternal)).toBeNull();
  });

  it("matches case-insensitively (which is why the Proxy canonicalises case)", () => {
    expect(resolve("/POST-5", publicToInternal)).toBe("/posts/5");
  });
});

describe("redirects (internal -> public)", () => {
  it("sends internal paths to the canonical public ones", () => {
    expect(resolve("/posts/5", internalToPublic)).toBe("/post-5");
    expect(resolve("/posts/5/comments", internalToPublic)).toBe("/post-5-comments");
  });

  it("round-trips every public URL", () => {
    for (const id of [1, 9, 10, 99, 123456789]) {
      for (const url of [routes.post(id), routes.postComments(id)]) {
        const internal = resolve(url, publicToInternal)!;
        expect(resolve(internal, internalToPublic)).toBe(url);
      }
    }
  });
});

describe("matchPublicPostPath (Proxy)", () => {
  it("recognises both pages and returns the canonical URL", () => {
    expect(matchPublicPostPath("/post-7")).toEqual({ id: 7, page: "post", canonical: "/post-7" });
    expect(matchPublicPostPath("/Post-7-Comments")).toEqual({
      id: 7,
      page: "comments",
      canonical: "/post-7-comments",
    });
  });

  it("agrees with the rewrite table on what is a post URL", () => {
    const samples = ["/post-1", "/post-01", "/post-0", "/post-x", "/post-3-comments", "/post-3-c"];
    for (const path of samples) {
      expect(matchPublicPostPath(path) !== null, path).toBe(
        resolve(path, publicToInternal) !== null,
      );
    }
  });
});

describe("parsePostId", () => {
  it("accepts positive integers without leading zeros", () => {
    expect(parsePostId("1")).toBe(1);
    expect(parsePostId("100")).toBe(100);
  });

  it.each([undefined, "", "0", "01", "-1", "1.5", "abc", "1e3", "1234567890"])(
    "rejects %s",
    (raw) => {
      expect(parsePostId(raw)).toBeNull();
    },
  );
});
