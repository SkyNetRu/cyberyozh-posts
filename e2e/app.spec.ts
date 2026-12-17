import { expect, test } from "@playwright/test";

test.describe("feed", () => {
  test("shows 12 posts and loads 12 more with Show More", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("article")).toHaveCount(12);

    await page.getByRole("link", { name: "Show More" }).click();
    await expect(page).toHaveURL(/\?page=2$/);
    await expect(page.getByRole("article")).toHaveCount(24);
    await expect(page.getByText("Showing 24 of 100 posts")).toBeVisible();
  });

  test("restores the loaded depth from the URL and ends at the last page", async ({ page }) => {
    await page.goto("/?page=99");
    await expect(page.getByRole("article")).toHaveCount(100);
    await expect(page.getByRole("link", { name: "Show More" })).toHaveCount(0);
    await expect(page.getByText("You've reached the end.")).toBeVisible();
  });
});

test.describe("custom routing", () => {
  test("post -> comments flow keeps the /post-{id} URL scheme", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /^Qui est esse$/i }).click();
    await expect(page).toHaveURL("/post-2");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/qui est esse/i);

    await page.getByRole("link", { name: /View comments/ }).click();
    await expect(page).toHaveURL("/post-2-comments");
    await expect(page.getByTestId("comments").getByRole("listitem")).toHaveCount(5);
  });

  test("internal and non-canonical URLs redirect to the canonical one", async ({ request }) => {
    for (const [from, to] of [
      ["/posts/3", "/post-3"],
      ["/posts/3/comments", "/post-3-comments"],
      ["/POST-3", "/post-3"],
    ]) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status(), from).toBe(308);
      expect(new URL(res.headers().location!, "http://x").pathname).toBe(to);
    }
  });

  test("unknown or malformed posts return a real 404", async ({ request }) => {
    for (const path of ["/post-999", "/post-999-comments", "/post-0", "/post-01", "/post-x"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
  });
});

test.describe("comments", () => {
  test("validates input and shows the new comment after submit", async ({ page }) => {
    await page.goto("/post-4-comments");
    const list = page.getByTestId("comments").getByRole("listitem");
    await expect(list).toHaveCount(5);

    await page.getByRole("button", { name: "Post comment" }).click();
    await expect(page.getByText("Name must be at least 2 characters")).toBeVisible();

    await page.getByLabel("Name").fill("E2E Tester");
    await page.getByLabel("Email").fill("e2e@example.com");
    await page.getByRole("textbox", { name: "Comment" }).fill("Posted from Playwright");
    await page.getByRole("button", { name: "Post comment" }).click();

    await expect(list).toHaveCount(6);
    await expect(list.last()).toContainText("Posted from Playwright");
    await expect(page.getByText("Your comment was posted.")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Comment" })).toHaveValue("");

    // JSONPlaceholder does not persist comments; ours survive a reload locally.
    await page.reload();
    await expect(list).toHaveCount(6);
    await list.last().getByRole("button", { name: "Delete your comment" }).click();
    await expect(list).toHaveCount(5);
  });
});
