const { test, expect } = require("@playwright/test");
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
});
for (const width of [320, 390, 430, 768, 1440, 1920, 2560]) {
  test("portfolio and project layouts at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    for (const path of [
      "/",
      "/projects/indian-banking-observatory/",
      "/projects/sip-calendar/",
      "/projects/second-attempt/",
      "/projects/trace-review/",
      "/projects/databridge/",
      "/projects/databridge/recovery.html",
      "/projects/incident-atlas/",
      "/projects/evalforge/",
    ]) {
      await page.goto(path);
      await expect(
        page
          .locator(
            path === "/"
              ? ".toc"
              : path.includes("sip-calendar")
                ? "#score"
                : path.includes("observatory")
                  ? "#ranking strong"
                  : path.includes("trace-review")
                    ? "#queue button"
                    : path.includes("second-attempt")
                      ? "#heat span"
                      : path.endsWith("recovery.html") ? "#chart li" : "table",
          )
          .first(),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBeLessThanOrEqual(width);
    }
  });
}
test("case anchors, keyboard toggle, theme and single CV", async ({ page }) => {
  await page.goto("/#stock-scoring");
  await expect(page.locator("#stock-scoring")).toHaveAttribute("open", "");
  await page.locator("#stock-scoring summary").press("Enter");
  await expect(page.locator("#stock-scoring")).not.toHaveAttribute("open", "");
  await expect(page).toHaveURL(/#work$/);
  await page.locator("#ai-cost summary").click();
  await expect(page).toHaveURL(/#ai-cost$/);
  await page.locator(".theme-toggle").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator('a[href$=".pdf"]')).toHaveCount(1);
  await expect(page.locator("#resume")).toHaveAttribute(
    "href",
    "/Jayant_Singh_Bisht_Resume.pdf",
  );
  await expect(page.locator("#lab,#role,textarea")).toHaveCount(0);
  await page.locator(".more-projects summary").click();
  await expect(page.locator(".more-projects h3")).toHaveCount(7);
  expect(
    (await page.request.get("/Jayant_Singh_Bisht_Resume.pdf")).status(),
  ).toEqual(200);
});
test("replay, recovery and regression", async ({ page }) => {
  await page.goto("/projects/databridge/");
  await page.locator("#advanced summary").first().click();
  await page.locator("#clean").click();
  await page.locator("#apply").click();
  await page.reload();
  await page.locator("#advanced summary").first().click();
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

test("phone interactions and cost context", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#ai-cost");
  await expect(page.locator(".stats a[href='#ai-cost']")).toContainText("84.5%");
  await expect(page.locator("#ai-cost summary")).not.toContainText("84.5%");
  await expect(page.locator("#ai-cost .story")).toContainText("92.6%");
  await page.goto("/projects/databridge/");
  await page.locator("#advanced summary").first().click();
  await page.locator("#swap").click();
  await expect(page.locator("#csv")).toBeVisible();
  await expect(page.locator("#apply")).toBeEnabled();
  await page.goto("/projects/incident-atlas/");
  await expect(page.locator("#trace i").first()).toBeVisible();
  await page.goto("/projects/evalforge/");
  await page.locator("#results button").nth(1).click();
  await expect(page.locator("#answer")).toBeFocused();
  await expect(page.locator("#answer")).toHaveValue("Q2");
});
test("offsetting settlements on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects/databridge/");
  await expect(page.locator("#counts")).toContainText("4 / 6");
  await expect(page.locator("#explain")).toContainText("short");
  await page.locator("#next").click();
  await expect(page.locator("#explain")).toContainText("over");
  await page.locator("#only").click();
  await expect(page.locator("#diff tr")).toHaveCount(7);
  await page.locator("#repair").click();
  await expect(page.locator("#diff")).toContainText("All payments match");
});

test("bank histories and role filters", async ({ page }) => {
  await page.goto("/projects/second-attempt/");
  await expect(page.locator("#heat span")).toHaveCount(9 * 12);
  await expect(page.locator("#years")).toContainText("1,301");
  await expect(page.locator("#rows tr")).toHaveCount(50);
  await page.locator("#find").fill("State Bank of India");
  await expect(page.locator("#rows")).toContainText("89.81%");
  await page.locator("#side").selectOption("beneficiary");
  await expect(page.locator("#rows")).toContainText("99.59%");
  await page.locator("#left").selectOption("0");
  await expect(page.locator("#contrast")).toContainText("different banks");
});
test("judge study costs and selection", async ({ page }) => {
  await page.goto("/projects/trace-review/research.html");
  await expect(page.locator("#scores tr")).toHaveCount(4);
  await expect(page.locator("#judge option:checked")).toHaveText("GLM-5.2");
  await page.locator("#mix").fill("1000");
  await expect(page.locator("#bars")).toContainText("$10.72");
  await page.locator("#original").click();
  await expect(page.locator("#bars")).toContainText("$1,072.00");
});
test("review a disputed grade without attributing an unknown trace", async ({
  page,
}) => {
  await page.goto("/projects/trace-review/research.html");
  await expect(page.locator("#trace")).toContainText("tr_04c21");
  await page.locator("#appeal").click();
  await page.locator("#why").fill("Wrong time period");
  await page.locator("#note button").click();
  await expect(page.locator("#trace")).toContainText("up_b13a5");
  await page.locator("#agree").click();
  await expect(page.locator("#agree")).toBeHidden();
  await page.locator("#missing").click();
  await expect(page.locator("#progress")).toContainText("3 of 3");
  const download = page.waitForEvent("download");
  await page.locator("#export").click();
  expect((await download).suggestedFilename()).toBe("decisions.json");
});

test("mobile comparison chart and grading breakdown", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects/second-attempt/");
  await page.locator("#value").click();
  await expect(page.locator("#total")).toContainText("314.2");
  await page.locator("#month button").last().click();
  await expect(page.locator("#bRate")).toHaveText("27");
  const y = await page
    .locator("#heat")
    .evaluate((h) =>
      [...h.querySelectorAll("b:not(.blank)")].map((b, i) =>
        Math.abs(b.offsetTop - h.querySelectorAll(".median")[i].offsetTop),
      ),
    );
  expect(Math.max(...y)).toBeLessThan(6);
  await page.goto("/projects/trace-review/research.html");
  await page.locator("#judge").selectOption("2");
  await expect(page.locator("#total")).toContainText("67.7%");
  await expect(page.locator("#tasks")).toContainText("62.6%");
});
test("replay, candidate comparison and retry guardrails", async ({ page }) => {
  await page.goto("/projects/second-attempt/");
  await expect(page.locator("#audit tr")).toHaveCount(92);
  await expect(page.locator("#runs")).toContainText("6.37");
  await page.locator("#lag").selectOption("1");
  await expect(page.locator("#runs")).toContainText("3.71");
  await page.locator("#period").selectOption("12");
  await expect(page.locator("#audit tr")).toHaveCount(192);
  await page.goto("/projects/trace-review/research.html");
  await expect(page.locator("#candidate .rank").first()).toContainText("Astra");
  await page.locator("#domain").selectOption("3");
  await expect(page.locator("#candidate .rank").first()).toContainText("Neon");
  await expect(page.locator("#checks p")).toHaveCount(16);
  await expect(page.locator("#checks")).not.toContainText("Mismatch");
  await page.locator("#status").selectOption("failed");
  await expect(page.locator("#outcome")).toContainText("Don’t pay again");
  await page.locator("#ledger").selectOption("clear");
  await expect(page.locator("#outcome")).toContainText("Offer another attempt");
});
test("review recorded replies and export a pilot decision", async ({
  page,
}) => {
  await page.goto("/projects/trace-review/");
  await expect(page.locator("#stats")).toContainText("8/12");
  await expect(page.locator("#stats")).toContainText("12/12");
  await page.locator("#changes").click();
  await expect(page.locator("#queue button")).toHaveCount(4);
  await page.locator("#block").click();
  await expect(page.locator("#status")).toContainText("reason");
  await page.locator("#reason").fill("Check the debit wording");
  await page.locator("#block").click();
  await expect(page.locator("#decision")).toHaveText("Hold release");
  await page.locator("#all").click();
  for (let i = 0; i < 12; i++) await page.locator("#approve").click();
  await expect(page.locator("#decision")).toHaveText("Ready for pilot");
  const result = page.waitForEvent("download");
  await page.locator("#export").click();
  expect((await result).suggestedFilename()).toBe("trace-review.json");
});
test("mobile import and unsafe recommendation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto("/projects/trace-review/");
  await expect(page.locator("#question")).toContainText("1,490");
  const item = require("../projects/trace-review/example.json")[0];
  const upload = (rows) =>
    page.locator("#file").setInputFiles({
      name: "cases.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(rows)),
    });
  await upload([item, item]);
  await expect(page.locator("#error")).toContainText("Duplicate");
  await upload([{ ...item, after: item.before }]);
  await expect(page.locator("#decision")).toHaveText("Hold release");
  await page.locator("#approve").click();
  await expect(page.locator("#decision")).toHaveText("Hold release");
  await page.locator("#todo").click();
  await expect(page.locator("#queue")).toContainText("No matching");
});
test("bank comparison and source coverage", async ({ page }) => {
  await page.goto("/projects/indian-banking-observatory/");
  await expect(page.locator("#pick h2")).toHaveText("Axis Bank");
  await expect(page.locator("#ranking strong").first()).toHaveText("1");
  for (const [idx, name] of [
    "Axis Bank",
    "Axis Bank",
    "State Bank of India",
    "ICICI Bank",
  ].entries()) {
    await page.locator("#use button").nth(idx).click();
    await expect(page.locator("#pick h2")).toHaveText(name);
  }
  await page.locator("#a").selectOption("0");
  await expect(page.locator("#results")).toContainText("two different");
  await page.locator("#b").selectOption("1");
  await expect(page.locator("#results")).toContainText("2.5");
  await expect(page.locator("#reading")).toContainText("HDFC Bank");
  await expect(page.locator("#escalations > div")).toHaveCount(8);
  await expect(page.locator("#stories article")).toHaveCount(9);
  await page.locator("#topic").selectOption("Choosing a bank");
  await expect(page.locator("#stories article")).toHaveCount(2);
  await page.locator("#states button").nth(1).click();
  await expect(page.locator("#message")).toContainText("Paid");
});
test("large monitor profile spacing", async ({ page }) => {
  for (const width of [1920, 2560]) {
    await page.setViewportSize({ width, height: 1440 });
    await page.goto("/");
    expect(
      await page.locator(".shell").evaluate((el) => el.offsetWidth),
    ).toBeGreaterThan(1500);
    expect(
      await page.locator(".side").evaluate((el) => el.offsetHeight),
    ).toBeLessThan(950);
    expect(
      await page
        .locator(".toc a")
        .first()
        .evaluate((el) => getComputedStyle(el, "::before").content),
    ).toBe("none");
  }
});
test("forward returns, historical peaks and offsetting payments", async ({
  page,
}) => {
  await page.goto("/projects/sip-calendar/");
  await expect(page.locator("#score")).toContainText("38 of 96");
  await expect(page.locator("#ledger tr")).toHaveCount(36);
  await page.locator("#fund").selectOption("119132");
  await expect(page.locator("#score")).toContainText("81 of 96");
  await page.locator("#high").click();
  await expect(page.locator("#difference")).toContainText("ahead");
  await page.locator("#years").selectOption("12");
  await page.locator("#base").selectOption("25");
  await expect(page.locator("#ledger tr")).toHaveCount(12);
  await expect(page.locator("#score")).toContainText("of 144");
  await page.goto("/projects/indian-banking-observatory/");
  await expect(page.locator("#historyGrid svg")).toHaveCount(9);
  await page.locator("#focusMonth").press("End");
  await expect(page.locator("#monthText")).toHaveText("Nov 2026");
  await page.goto("/projects/databridge/");
  await expect(page.locator("#flow")).toContainText("cancels out");
  await page.locator("#repair").click();
  await expect(page.locator("#flow")).toBeHidden();
});
test("SIP history, skipped cash, broker queues and filing checks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto("/projects/sip-calendar/");
  await expect(page.locator("#riskRows > div")).toHaveCount(10);
  await expect(page.locator("#horizons button")).toHaveCount(45);
  await expect(page.locator("#sample")).toContainText("108 overlapping");
  await page.locator("#amount").selectOption("10000");
  await page.locator("#span").selectOption("120");
  await page.locator("#one").selectOption("118955");
  await expect(page.locator("#gap")).toContainText("30,000 cash");
  await page.locator("#shock").click();
  await expect(page.locator("#pauseChart polyline")).toHaveCount(1);
  await expect(page.locator("#sensitivity")).toContainText("day 5");
  await expect(page.locator("#wealth svg")).toBeVisible();
  await page.locator("#riskSpan").selectOption("12");
  await expect(page.locator("#sample")).toContainText("156 overlapping");
  await page.locator("#cohortFund").selectOption("119132");
  await expect(page.locator("#cohortDate option")).toHaveCount(156);
  await page.locator("#cohortDate").selectOption("0");
  await expect(page.locator("#cohortResult")).toContainText("2013-01 → 2013-12");
  await page.locator("#cohortWorst").click();
  await expect(page.locator("#cohortResult")).toContainText("1,20,000");
  await page.goto("/projects/indian-banking-observatory/#brokers");
  await expect(page.locator("#brokerDesc")).toContainText("634 received");
  await page.locator("#brokerTotals button").nth(2).click();
  await expect(page.locator("#brokerDesc")).toContainText("51 still pending");
  await page.goto("/projects/databridge/#filings");
  await expect(page.locator(".fact.Mismatch")).toHaveCount(4);
  await page
    .locator("#claims")
    .fill("Infosys | FY26 | Profit to owners | 29440 | crore");
  await expect(page.locator(".fact.Match")).toHaveCount(1);
  await page.locator("#claims").fill("infosys | fy26 | REVENUE | 1,78,650 | CRORE");
  await expect(page.locator(".fact.Match")).toHaveCount(1);
  await page.locator("#claims").fill("<img>|FY26|Revenue|800|crore");
  await expect(page.locator(".fact.Review")).toHaveCount(1);
  await expect(page.locator("#factCards img")).toHaveCount(0);
});
test("research navigation, compact mastheads and monthly trends", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("#projects > ul > li")).toHaveCount(2);
  await page.goto("/projects/indian-banking-observatory/");
  await expect(page.locator("#ranking svg")).toHaveCount(9);
  expect((await page.locator(".mast").boundingBox()).height).toBeLessThan(90);
  await page.locator("#use button").nth(1).click();
  await expect(page.locator("#ranking svg")).toHaveCount(0);
  await page.goto("/projects/sip-calendar/");
  await expect(page.locator("#asof")).toHaveText("2026-11");
  await expect(page.locator(".chapters [aria-current]")).toHaveText("Growth");
  await page.locator("#wealth svg").click({ position: { x: 54, y: 100 } });
  await expect(page.locator("#asof")).toHaveText("2021-12");
});
test("monthly download works before expanding and chart supports keys", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/projects/sip-calendar/");
  await expect(page.locator("#audit")).toBeHidden();
  const download=page.waitForEvent("download");
  await page.locator("#savePlan").click();
  expect((await download).suggestedFilename()).toBe("sip-comparison.csv");
  await page.locator("#point").press("ArrowLeft");
  await expect(page.locator("#asof")).toHaveText("2026-10");
  await page.locator(".ledger summary").click();
  await expect(page.locator("#audit th").nth(2)).toContainText("UTI Nifty 50");
  expect((await page.locator("#savePlan").boundingBox()).y).toBeLessThan((await page.locator("#audit").boundingBox()).y);
});

test("fund scenarios and bank size adjustment",async({page})=>{
  await page.goto("/projects/sip-calendar/#reliability");
  await expect(page.locator("#rateTable tbody tr")).toHaveCount(3);
  await expect(page.locator("#reliability h2").first()).toBeInViewport();
  const first=page.locator("#rateTable tbody tr").first();
  await expect(first).toContainText("Reference");
  await page.locator("#inflation").selectOption("0");
  expect(await first.locator("td").nth(1).innerText()).toBe(await first.locator("td").first().innerText());
  await page.locator("#reference").selectOption("119707");
  await expect(first).not.toContainText("Reference");
  await page.goto("/projects/indian-banking-observatory/#base");
  await expect(page.locator(".baseRow")).toHaveCount(5);
  await expect(page.locator(".baseRow").first()).toContainText("Axis");
  await page.locator("#scaleBy").selectOption("count");
  await expect(page.locator(".baseRow").first()).toContainText("SBI");
});

test("research accessibility and rendering diagnostics",async({page,browserName})=>{
  test.skip(browserName!=="chromium");
  test.setTimeout(90000);
  for(const [path,selector] of [["/#help-support","#indicator-access"],["/projects/sip-calendar/","#rateTable tr"],["/projects/indian-banking-observatory/","#baseChart .baseRow"]]){
    await page.goto(path);
    await page.locator(selector).first().waitFor();
    await page.addScriptTag({path:require.resolve("axe-core/axe.min.js")});
    const report=await page.evaluate(async()=>{
      const paints=performance.getEntriesByType("paint").map(x=>[x.name,Math.round(x.startTime)]);
      const {violations}=await window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});
      return {paints,violations:violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes.slice(0,3).map(n=>n.target)])};
    });
    console.log("AUDIT",path,JSON.stringify(report));
    expect(report.violations.filter(v=>["serious","critical"].includes(v[1]))).toEqual([]);
  }
});

test("feedback opens a draft with no visitor data",async({page})=>{
  for(const path of ["sip-calendar","indian-banking-observatory"]){
    await page.goto("/projects/"+path+"/");
    const links=page.locator("#feedback a");
    await expect(links).toHaveCount(2);
    for(const link of await links.all()){
      const u=new URL(await link.getAttribute("href"));
      expect(u.protocol).toBe("mailto:");
      expect(u.pathname).toBe("iamjayant246@gmail.com");
      expect(u.searchParams.get("body")).toBeTruthy();
    }
  }
});

test("case evidence fits phones and wide monitors", async ({ page }) => {
  for (const width of [320, 1440, 2560]) {
    await page.setViewportSize({width, height:850});
    for (const id of ["ai-cost","help-support","stock-scoring","evaluation"]) {
      await page.goto("/#" + id);
      const pair = page.locator("#" + id + " .panes");
      await expect(pair).toBeVisible();
      await expect(pair.locator("section")).toHaveCount(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
  await expect(page.locator(".cost-index tbody tr")).toHaveCount(3);
});
test("studies inherit the portfolio theme and render comparisons", async ({page}) => {
  await page.goto("/");
  await page.locator(".theme-toggle:visible").first().click();
  for (const [slug,selector,count] of [["sip-calendar",".relative-row",3],["indian-banking-observatory",".month-strip span",12]]) {
    await page.goto("/projects/"+slug+"/");
    await expect(page.locator("html")).toHaveCSS("color-scheme","light");
    await expect(page.locator(selector)).toHaveCount(count);
  }
});
test("recovery evidence is visible from the homepage and fails closed", async ({page})=>{
  await page.goto("/#projects");
  await page.getByRole("link",{name:"DataBridge",exact:true}).click();
  await expect(page.locator("#chart li")).toHaveCount(10);
  await expect(page.locator("#result")).toContainText("one ₹399 credit");
  await page.route("**/runs.json",r=>r.fulfill({json:[]}));
  await page.reload();
  await expect(page.locator("#result")).toContainText("Could not verify");
  await expect(page.locator("#chart li")).toHaveCount(0);
});
