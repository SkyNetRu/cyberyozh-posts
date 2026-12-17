import { describe, expect, it } from "vitest";

import { commentSchema, newCommentSchema } from "./schemas";

describe("newCommentSchema", () => {
  const valid = { name: "Ada", email: "ada@example.com", body: "Nice post" };

  it("accepts and trims valid input", () => {
    expect(newCommentSchema.parse({ ...valid, name: "  Ada  " }).name).toBe("Ada");
  });

  it.each([
    ["name", "A"],
    ["email", "nope"],
    ["body", "  "],
    ["body", "x".repeat(2001)],
  ])("rejects invalid %s", (field, value) => {
    expect(newCommentSchema.safeParse({ ...valid, [field]: value }).success).toBe(false);
  });
});

describe("commentSchema", () => {
  it("coerces the string postId echoed by POST /posts/:id/comments", () => {
    const parsed = commentSchema.parse({ id: 501, postId: "3", name: "a", email: "b", body: "c" });
    expect(parsed.postId).toBe(3);
  });
});
