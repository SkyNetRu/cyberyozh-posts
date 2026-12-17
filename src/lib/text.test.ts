import { describe, expect, it } from "vitest";

import {
  capitalize,
  initials,
  parsePage,
  readingTimeMinutes,
  toParagraphs,
  toSnippet,
} from "./text";

describe("toSnippet", () => {
  it("returns short text unchanged (whitespace collapsed)", () => {
    expect(toSnippet("hello\n  world", 50)).toBe("hello world");
  });

  it("cuts on a word boundary and adds an ellipsis", () => {
    const result = toSnippet("lorem ipsum dolor sit amet consectetur", 20);
    expect(result).toBe("lorem ipsum dolor…");
    expect(result.length).toBeLessThanOrEqual(21);
  });

  it("hard-cuts a single long word", () => {
    expect(toSnippet("a".repeat(30), 10)).toBe(`${"a".repeat(10)}…`);
  });

  it("does not leave trailing punctuation before the ellipsis", () => {
    expect(toSnippet("one two, three four five six", 9)).toBe("one two…");
  });
});

describe("text helpers", () => {
  it("capitalize", () => expect(capitalize("qui est esse")).toBe("Qui est esse"));
  it("toParagraphs", () => expect(toParagraphs("a b\n\nc d\n")).toEqual(["A b", "C d"]));
  it("readingTimeMinutes is at least 1", () => expect(readingTimeMinutes("a few words")).toBe(1));
  it("initials", () => {
    expect(initials("Leanne Graham")).toBe("LG");
    expect(initials("eliseo")).toBe("EL");
    expect(initials("")).toBe("?");
  });
});

describe("parsePage", () => {
  it.each([
    [undefined, 1],
    ["2", 2],
    ["0", 1],
    ["-3", 1],
    ["abc", 1],
    ["2.5", 1],
    ["999", 9],
    [["3", "4"], 3],
  ] as const)("%s -> %s", (raw, expected) => {
    expect(parsePage(raw as string | string[] | undefined, 9)).toBe(expected);
  });
});
