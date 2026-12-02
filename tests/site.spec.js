const { test, expect } = require("@playwright/test");

const STAGE_TITLES = [
  "Problem Discovery",
  "Research",
  "Strategy",
  "Prioritization",
  "Roadmap",
  "PRD",
  "Design",
  "Development",
  "Launch",
  "Analytics",
];

test.describe("Portfolio content and accuracy", () => {
  test("loads the real identity, role, and contact details", async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/");

    await expect(page).toHaveTitle("Anish Raj Ekka · Aspiring Product Manager");
    await expect(page.locator("h1")).toContainText("clear product decisions");
    await expect(page.locator(".hero-lede")).toContainText("Anish Raj Ekka");
    await expect(page.locator(".hero-lede")).toContainText("aspiring");
    await expect(page.locator(".detail-row")).toContainText(["anishekka424@email.com", "+91-9861715327"]);
    await expect(page.locator(".detail-row").filter({ hasText: "Location" })).toContainText(
      "Sundargarh, Odisha"
    );

    expect(pageErrors).toEqual([]);
  });

  test("does not show LinkedIn or placeholder links", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator('a[href*="linkedin" i]')).toHaveCount(0);
    await expect(page.locator('a[href=""]')).toHaveCount(0);
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
    await expect(page.getByText(/linkedin/i)).toHaveCount(0);
  });

  test("links to the real GitHub profile and MMR repository", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator('a[href="https://github.com/Anishekka"]')).not.toHaveCount(0);
    await expect(
      page.locator('a[href="https://github.com/Priyanshusinha-A/MMR-Job-Assistance-"]')
    ).toHaveCount(1);
    await expect(page.locator('a[href="Anish_Raj_Ekka.pdf"]')).toHaveCount(1);
  });

  test("contains all ten product stages in order", async ({ page }) => {
    await page.goto("/");

    const stages = page.locator(".stage");
    await expect(stages).toHaveCount(10);

    const titles = await stages.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("data-title"))
    );
    expect(titles).toEqual(STAGE_TITLES);

    const honestyNotes = await page.locator(".stage-honesty").count();
    expect(honestyNotes).toBe(10);
  });

  test("separates contributed analysis from repository implementation", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText("My documented contribution")).toBeVisible();
    await expect(page.getByText("Implemented in the repository")).toBeVisible();
    await expect(page.getByText(/not my claimed commits/i)).toBeVisible();
    await expect(page.getByText(/Proposed ideas only/i)).toBeVisible();
    await expect(page.getByText(/experienced product manager/i)).toHaveCount(0);
  });

  test("internal anchors resolve and the resume is served", async ({ page }) => {
    await page.goto("/");

    const brokenAnchors = await page.evaluate(() =>
      Array.from(document.querySelectorAll('a[href^="#"]'))
        .map((anchor) => anchor.getAttribute("href"))
        .filter((href) => href !== "#" && !document.querySelector(href))
    );
    expect(brokenAnchors).toEqual([]);

    const resume = await page.request.get("/Anish_Raj_Ekka.pdf");
    expect(resume.ok()).toBeTruthy();
  });
});

test.describe("Interactions", () => {
  test("journey progress highlights current and completed stages", async ({ page }) => {
    await page.goto("/");
    await page.locator("#stage-5").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(500);

    const stage5 = page.locator("#stage-5");
    await expect(stage5).toHaveClass(/is-current/);

    for (const index of [1, 2, 3, 4]) {
      await expect(page.locator(`#stage-${index}`)).toHaveClass(/is-complete/);
    }

    const percent = await page.locator("#rail-percent").textContent();
    expect(percent).not.toBe("0%");

    const lineHeight = await page.locator("#journey-line-fill").evaluate((el) => el.style.height);
    expect(parseFloat(lineHeight)).toBeGreaterThan(0);
  });

  test("hero canvas renders the abstract ecosystem", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(600);

    const canvasInfo = await page.locator("#ecosystem-canvas").evaluate((canvas) => ({
      width: canvas.width,
      height: canvas.height,
      dataLength: canvas.toDataURL().length,
    }));

    expect(canvasInfo.width).toBeGreaterThan(100);
    expect(canvasInfo.height).toBeGreaterThan(100);
    expect(canvasInfo.dataLength).toBeGreaterThan(3000);
  });

  test("mobile layout has no horizontal scroll and keeps progress readable", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    await page.goto("/");

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);

    await expect(page.locator("#mobile-progress")).toBeVisible();
    await page.locator("#stage-10").evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(400);
    await expect(page.locator("#mobile-stage-label")).toContainText("Analytics");

    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(mobileOverflow).toBeLessThanOrEqual(overflow.innerWidth + 1);

    await context.close();
  });

  test("reduced motion still reveals all content", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto("/");

    const opacity = await page.locator(".section-heading").first().evaluate((el) =>
      window.getComputedStyle(el).opacity
    );
    expect(opacity).toBe("1");

    await context.close();
  });
});
