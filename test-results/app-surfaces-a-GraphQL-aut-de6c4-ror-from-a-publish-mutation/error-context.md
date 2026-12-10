# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> surfaces a GraphQL authorization error from a publish mutation
- Location: tests\app.spec.ts:76:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('status')
Expected substring: "Content published successfully"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toContainText" getByRole('status') with timeout 5000ms
  - waiting for getByRole('status')

```

```yaml
- dialog "Inside the makers’ morning ritual":
  - heading "Inside the makers’ morning ritual" [level=2]
  - button "Close details":
    - img
  - text: All content
  - img
  - text: Details Video
  - button "Upload new cover":
    - img
    - text: Change cover
  - text: VIDEO · CREATED BY MARCUS REID
  - heading "Inside the makers’ morning ritual" [level=2]
  - paragraph: A thoughtful look at the people, ideas and small details shaping what comes next.
  - text: Published Ready to publish Title
  - textbox "Title": Inside the makers’ morning ritual
  - text: Visibility
  - combobox "Visibility": Public
  - text: Last updated
  - strong: Just now
  - text: Workspace
  - strong: Northstar Media
  - button "Save changes" [disabled]:
    - img
    - text: Save changes
  - button "Unpublish":
    - img
    - text: Unpublish
  - button "Close":
    - img
    - text: Close
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | test.beforeEach(async ({ page }) => {
  4  |   await page.goto("/");
  5  |   await expect(
  6  |     page.getByRole("heading", { name: "All content" }),
  7  |   ).toBeVisible();
  8  |   await expect(
  9  |     page.getByRole("button", { name: /View The quiet art of starting over/ }),
  10 |   ).toBeVisible();
  11 | });
  12 | 
  13 | test("shows a GraphQL error and can retry a failed content request", async ({
  14 |   page,
  15 | }) => {
  16 |   await page.getByRole("button", { name: "Fail next content request" }).click();
  17 |   await expect(page.getByRole("alert")).toContainText(
  18 |     "could not load this workspace",
  19 |   );
  20 |   await page.getByRole("alert").getByRole("button", { name: "Retry" }).click();
  21 |   await expect(page.getByRole("alert")).toHaveCount(0);
  22 |   await expect(
  23 |     page.getByRole("button", { name: /View The quiet art of starting over/ }),
  24 |   ).toBeVisible();
  25 | });
  26 | 
  27 | test("renders partial GraphQL data with a recoverable warning", async ({
  28 |   page,
  29 | }) => {
  30 |   await page.getByRole("button", { name: "Return partial content" }).click();
  31 |   await expect(page.getByRole("alert")).toContainText(
  32 |     "Some content could not be loaded",
  33 |   );
  34 |   await expect(
  35 |     page.getByRole("button", { name: /View The quiet art of starting over/ }),
  36 |   ).toBeVisible();
  37 |   await expect(
  38 |     page.getByRole("button", { name: /View Inside the makers/ }),
  39 |   ).toBeVisible();
  40 |   await expect(
  41 |     page.getByRole("button", { name: /View A field guide to slower cities/ }),
  42 |   ).toHaveCount(0);
  43 | });
  44 | 
  45 | test("creates a draft through the GraphQL mutation", async ({ page }) => {
  46 |   await page.getByRole("button", { name: "New content" }).click();
  47 |   await page.getByLabel("Title").fill("Playwright-created draft");
  48 |   await page.getByLabel("Content type").click();
  49 |   await page.getByRole("option", { name: "Podcast" }).click();
  50 |   await page.getByRole("button", { name: "Create draft" }).click();
  51 |   await expect(page.locator("#detail-title")).toHaveText(
  52 |     "Playwright-created draft",
  53 |   );
  54 |   await page.getByRole("button", { name: "Close details" }).click();
  55 |   await expect(
  56 |     page.getByRole("button", { name: /View Playwright-created draft/ }),
  57 |   ).toBeVisible();
  58 | });
  59 | 
  60 | test("placeholder inputs guide users to create searchable content", async ({
  61 |   page,
  62 | }) => {
  63 |   await expect(
  64 |     page.getByRole("textbox", { name: "Search content" }),
  65 |   ).toHaveAttribute("placeholder", "Search by title…");
  66 |   await page.getByRole("button", { name: "New content" }).click();
  67 |   await expect(page.getByRole("textbox", { name: "Title" })).toHaveAttribute(
  68 |     "placeholder",
  69 |     "Give this draft a title",
  70 |   );
  71 |   await expect(
  72 |     page.getByRole("button", { name: "Create draft" }),
  73 |   ).toBeDisabled();
  74 | });
  75 | 
  76 | test("surfaces a GraphQL authorization error from a publish mutation", async ({
  77 |   page,
  78 | }) => {
  79 |   await page.getByRole("button", { name: "Revoke publish access" }).click();
  80 |   await page.getByRole("button", { name: /View Inside the makers/ }).click();
  81 |   await page.getByRole("button", { name: "Publish" }).click();
  82 |   await expect(page.locator(".notice-error")).toContainText(
  83 |     "Publishing requires Owner access",
  84 |   );
  85 |   await page.getByRole("button", { name: "Publish" }).click();
> 86 |   await expect(page.getByRole("status")).toContainText(
     |                                          ^ Error: expect(locator).toContainText(expected) failed
  87 |     "Content published successfully",
  88 |   );
  89 | });
  90 | 
```