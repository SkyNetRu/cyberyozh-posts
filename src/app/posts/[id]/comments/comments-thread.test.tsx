// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Comment } from "@/lib/schemas";

import type { CommentFormState } from "./actions";
import { CommentsThread } from "./comments-thread";

// The Server Function is replaced by a controllable mock.
const submitComment =
  vi.fn<
    (postId: number, prev: CommentFormState, formData: FormData) => Promise<CommentFormState>
  >();
vi.mock("./actions", () => ({
  submitComment: (...args: Parameters<typeof submitComment>) => submitComment(...args),
}));

const remote: Comment[] = [
  { id: 1, postId: 3, name: "first comment", email: "a@x.io", body: "hello" },
  { id: 2, postId: 3, name: "second comment", email: "b@x.io", body: "world" },
];

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, body = "My new comment") {
  await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(screen.getByRole("textbox", { name: "Comment" }), body);
}

const items = () => within(screen.getByTestId("comments")).getAllByRole("listitem");

describe("CommentsThread", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => cleanup());

  it("shows the comment optimistically, then keeps it after the server confirms", async () => {
    const user = userEvent.setup();
    const reply = deferred<CommentFormState>();
    submitComment.mockReturnValueOnce(reply.promise);

    render(<CommentsThread postId={3} initialComments={remote} />);
    expect(items()).toHaveLength(2);

    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    // Optimistic entry while the request is in flight.
    expect(items()).toHaveLength(3);
    expect(items()[2]).toHaveTextContent("Sending…");
    expect(screen.getByRole("button", { name: /Posting/ })).toBeDisabled();

    reply.resolve({
      status: "success",
      values: { name: "Ada Lovelace", email: "ada@example.com", body: "" },
      comment: {
        id: 501,
        postId: 3,
        name: "Ada Lovelace",
        email: "ada@example.com",
        body: "My new comment",
      },
      submittedAt: 1,
    });

    expect(await screen.findByText("Your comment was posted.")).toBeInTheDocument();
    expect(items()).toHaveLength(3); // no duplicate from optimistic + real
    expect(items()[2]).toHaveTextContent("My new comment");
    expect(items()[2]).toHaveTextContent("saved locally");
    expect(screen.getByRole("heading", { name: "3 comments" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("comments:post-3")!)).toHaveLength(1);
  });

  it("does not show an optimistic entry for invalid input and renders field errors", async () => {
    const user = userEvent.setup();
    submitComment.mockResolvedValueOnce({
      status: "error",
      values: { name: "A", email: "nope", body: "" },
      fieldErrors: { name: ["Name must be at least 2 characters"] },
    });

    render(<CommentsThread postId={3} initialComments={remote} />);
    await user.type(screen.getByLabelText("Name"), "A");
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(await screen.findByText("Name must be at least 2 characters")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Name")).toHaveValue("A"); // value preserved
    expect(items()).toHaveLength(2);
  });

  it("restores the user's comments from localStorage and lets them delete one", async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      "comments:post-3",
      JSON.stringify([
        { localId: "x1", postId: 3, name: "Me", email: "me@x.io", body: "kept", createdAt: 1 },
      ]),
    );

    render(<CommentsThread postId={3} initialComments={remote} />);
    expect(items()).toHaveLength(3);

    await user.click(screen.getByRole("button", { name: "Delete your comment" }));
    expect(items()).toHaveLength(2);
    expect(localStorage.getItem("comments:post-3")).toBeNull();
  });

  it("ignores corrupted localStorage data", () => {
    localStorage.setItem("comments:post-3", "{not json");
    render(<CommentsThread postId={3} initialComments={remote} />);
    expect(items()).toHaveLength(2);
  });
});
