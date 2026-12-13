import { expect, test } from "@playwright/test";

test.describe("QR route resolution", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/qr-test");
  });

  test("resolves issue payload", async ({ page }) => {
    await page.getByTestId("sample-issue").click();
    await expect(page.getByTestId("detected-kind")).toHaveText("issue");
    await expect(page.getByTestId("target-path")).toHaveText(/\/transactions\/issue\?book_id=/);
    await expect(page.getByTestId("target-path")).toHaveText(/student_key=/);
  });

  test("resolves return payload", async ({ page }) => {
    await page.getByTestId("sample-return").click();
    await expect(page.getByTestId("detected-kind")).toHaveText("return");
    await expect(page.getByTestId("target-path")).toHaveText(/\/transactions\/return\?student_key=/);
  });

  test("resolves transaction payload", async ({ page }) => {
    await page.getByTestId("sample-transaction").click();
    await expect(page.getByTestId("detected-kind")).toHaveText("transaction");
    await expect(page.getByTestId("target-path")).toHaveText(/\/transactions\/return\?transaction_id=/);
  });

  test("resolves book payload", async ({ page }) => {
    await page.getByTestId("sample-book").click();
    await expect(page.getByTestId("detected-kind")).toHaveText("book");
    await expect(page.getByTestId("target-path")).toHaveText(/\/books\//);
  });

  test("falls back unknown payload to book path", async ({ page }) => {
    await page.getByTestId("sample-unknown").click();
    await expect(page.getByTestId("detected-kind")).toHaveText("unknown");
    await expect(page.getByTestId("target-path")).toHaveText("/books/custom-book-reference-77");
  });
});