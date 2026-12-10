import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "All content" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /View The quiet art of starting over/ }),
  ).toBeVisible();
});

test("shows a GraphQL error and can retry a failed content request", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Fail next content request" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "could not load this workspace",
  );
  await page.getByRole("alert").getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /View The quiet art of starting over/ }),
  ).toBeVisible();
});

test("renders partial GraphQL data with a recoverable warning", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Return partial content" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Some content could not be loaded",
  );
  await expect(
    page.getByRole("button", { name: /View The quiet art of starting over/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /View Inside the makers/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /View A field guide to slower cities/ }),
  ).toHaveCount(0);
});

test("creates a draft through the GraphQL mutation", async ({ page }) => {
  await page.getByRole("button", { name: "New content" }).click();
  await page.getByLabel("Title").fill("Playwright-created draft");
  await page.getByLabel("Content type").click();
  await page.getByRole("option", { name: "Podcast" }).click();
  await page.getByRole("button", { name: "Create draft" }).click();
  await expect(page.locator("#detail-title")).toHaveText(
    "Playwright-created draft",
  );
  await page.getByRole("button", { name: "Close details" }).click();
  await expect(
    page.getByRole("button", { name: /View Playwright-created draft/ }),
  ).toBeVisible();
});

test("placeholder inputs guide users to create searchable content", async ({
  page,
}) => {
  await expect(
    page.getByRole("textbox", { name: "Search content" }),
  ).toHaveAttribute("placeholder", "Search by title…");
  await page.getByRole("button", { name: "New content" }).click();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveAttribute(
    "placeholder",
    "Give this draft a title",
  );
  await expect(
    page.getByRole("button", { name: "Create draft" }),
  ).toBeDisabled();
});

test("keeps the mobile bottom navigation evenly aligned and reachable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  const tabs = navigation.getByRole("link");
  await expect(tabs).toHaveCount(4);
  for (const tab of await tabs.all()) await expect(tab).toBeVisible();
  await expect(page.locator(".profile-row")).toBeHidden();
  await expect(page.locator(".top-avatar")).toBeVisible();
  const sidebar = await page.locator(".sidebar").boundingBox();
  const tabCenters = await tabs.evaluateAll((links) => links.map((link) => {
    const bounds = link.getBoundingClientRect();
    return bounds.x + bounds.width / 2;
  }));
  expect(sidebar?.y + sidebar?.height).toBe(844);
  expect(tabCenters[1] - tabCenters[0]).toBeCloseTo(tabCenters[2] - tabCenters[1], 0);
  expect(tabCenters[2] - tabCenters[1]).toBeCloseTo(tabCenters[3] - tabCenters[2], 0);
});

test("surfaces a GraphQL authorization error from a publish mutation", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Revoke publish access" }).click();
  await page.getByRole("button", { name: /View Inside the makers/ }).click();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.locator(".notice-error")).toContainText(
    "Publishing requires Owner access",
  );
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Content published successfully",
  );
});
