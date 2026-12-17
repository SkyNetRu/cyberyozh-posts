import { describe, expect, it } from "vitest";

import { internalToPublic, parsePostId, POST_ID_PATTERN, publicToInternal, routes } from "./routes";

/** Minimal path-to-regexp-like matcher for the `/prefix-:id(regex)suffix` shapes we use. */
function toRegExp(source: string): RegExp {
  const pattern = source.replace(/:id\(([^)]+)\)/, "($1)");
  return new RegExp(`^${pattern}$`);
}

function resolve(path: string, rules: { source: string; destination: string }[]) {
  for (const rule of rules) {
    const m = toRegExp(rule.source).exec(path);
    if (m) return rule.destination.replace(":id", m[1]);
  }
  return null;
}

describe("routes", () => {
  it("builds public URLs", () => {
    expect(routes.post(7)).toBe("/post-7");
    expect(routes.postComments(7)).toBe("/post-7-comments");
  });

  it.each([
    ["/post-1", "/posts/1"],
    ["/post-100", "/posts/100"],
    ["/post-42-comments", "/posts/42/comments"],
  ])("rewrites %s -> %s", (from, to) => {
    expect(resolve(from, publicToInternal)).toBe(to);
  });

  it.each(["/post-0", "/post-01", "/post-abc", "/post-", "/post-1-comment", "/posts-1"])(
    "does not rewrite %s",
    (path) => {
      expect(resolve(path, publicToInternal)).toBeNull();
    },
  );

  it("redirects internal paths back to the canonical public ones", () => {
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

  it("is consistent with the proxy matcher pattern", () => {
    expect(POST_ID_PATTERN).toBe("[1-9]\\d{0,8}");
  });
});
