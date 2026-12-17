// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Post } from "@/lib/schemas";

import { LoadMore } from "./load-more";

const posts = (from: number, count: number): Post[] =>
  Array.from({ length: count }, (_, i) => ({
    id: from + i,
    userId: 1,
    title: `post ${from + i}`,
    body: "body",
  }));

const pageResponse = (page: number, list: Post[], hasMore: boolean) =>
  new Response(JSON.stringify({ posts: list, page, total: 30, hasMore }), { status: 200 });

describe("LoadMore", () => {
  afterEach(() => cleanup());

  it("fetches exactly the next page, appends it and mirrors ?page= into the URL", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(pageResponse(2, posts(13, 12), true))
      .mockResolvedValueOnce(pageResponse(3, posts(25, 6), false));
    const replaceState = vi.spyOn(window.history, "replaceState");

    render(<LoadMore startPage={1} startShown={12} total={30} hasMore />);
    expect(screen.getByRole("status")).toHaveTextContent("Showing 12 of 30 posts");
    // A real link: works without JavaScript.
    expect(screen.getByRole("link", { name: "Show More" })).toHaveAttribute("href", "/?page=2");

    await user.click(screen.getByRole("link", { name: "Show More" }));
    expect(await screen.findByText("Post 24")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/posts?page=2");
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/?page=2");
    expect(screen.getByRole("status")).toHaveTextContent("Showing 24 of 30 posts");

    await user.click(screen.getByRole("link", { name: "Show More" }));
    expect(await screen.findByText("You've reached the end.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/posts?page=3");
    expect(screen.getAllByRole("article")).toHaveLength(18);
    expect(screen.queryByRole("link", { name: "Show More" })).not.toBeInTheDocument();
  });

  it("shows an error and retries the same page", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("oops", { status: 500 }))
      .mockResolvedValueOnce(pageResponse(2, posts(13, 12), true));

    render(<LoadMore startPage={1} startShown={12} total={30} hasMore />);
    await user.click(screen.getByRole("link", { name: "Show More" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load more posts");
    await user.click(screen.getByRole("link", { name: "Retry" }));
    expect(await screen.findByText("Post 13")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/posts?page=2");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
