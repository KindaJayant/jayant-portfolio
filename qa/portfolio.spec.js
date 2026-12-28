const { test, expect } = require("@playwright/test");
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
});
for (const width of [320, 768, 1440]) {
  test("portfolio and project layouts at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    for (const path of [
      "/",
      "/projects/databridge/",
      "/projects/incident-atlas/",
      "/projects/evalforge/",
    ]) {
      await page.goto(path);
      await expect(
        page.locator(path === "/" ? ".toc" : "table").first(),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBeLessThanOrEqual(width);
    }
  });
}
test("case anchors, keyboard toggle, theme and CV selection", async ({
  page,
}) => {
  await page.goto("/#stock-scoring");
  await expect(page.locator("#stock-scoring")).toHaveAttribute("open", "");
  await page.locator("#stock-scoring summary").press("Enter");
  await expect(page.locator("#stock-scoring")).not.toHaveAttribute("open", "");
  await page.locator(".theme-toggle").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.locator('a[href="#resume"]').first().click();
  for (const [i, pdf] of [
    "Jayant_Bisht_FDE.pdf",
    "Jayant_Singh_Bisht_Resume.pdf",
    "Jayant_Bisht_Applied_AI.pdf",
  ].entries()) {
    await page.locator("#role").selectOption(String(i));
    await expect(page.locator("#download")).toHaveAttribute("href", pdf);
    await expect(page.locator("#paper")).toBeVisible();
    expect((await page.request.get("/" + pdf)).status()).toEqual(200);
  }
});
test("replay, recovery and regression", async ({ page }) => {
  await page.goto("/projects/databridge/");
  await page.locator("#clean").click();
  await page.locator("#apply").click();
  await page.reload();
  await page.locator("#clean").click();
  await expect(page.locator("#apply")).toBeDisabled();
  await page.locator("#undo").click();
  await expect(page.locator("#apply")).toBeEnabled();
  await page.goto("/projects/incident-atlas/");
  await page.locator("#ongoing").click();
  await expect(page.locator("#notes")).toContainText("No rollback");
  await page.goto("/projects/evalforge/");
  await page.locator("#v1").click();
  await expect(page.locator("#metrics")).toContainText("Eligible");
  await page.locator("#v2").click();
  await expect(page.locator("#reason")).toContainText("Cost budget");
});
test("local navigation timings", async ({ page }, info) => {
  await page.goto("/");
  const data = await page.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    return {
      dom: n.domContentLoadedEventEnd,
      load: n.loadEventEnd,
      bytes: n.encodedBodySize,
    };
  });
  console.log(info.project.name, JSON.stringify(data));
  expect(data.dom).toBeGreaterThan(0);
});
