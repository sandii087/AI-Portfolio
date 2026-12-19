import { test, expect } from "@playwright/test";

const FORBIDDEN = ["230+", "github.io", "Class XII", "awaiting deployment approval", "no other projects"];

test("homepage has one headline, two primary actions and no stale copy", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("AI Evaluator & Quality Assurance");
  await expect(page.locator("#top").getByText(/I check whether AI agents did what they claimed/)).toBeVisible();
  await expect(page.getByRole("link", { name: /See my work/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Try the Evaluation Lab/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Résumé/i }).first()).toBeVisible();

  const body = (await page.locator("body").innerText()).toLowerCase();
  for (const term of FORBIDDEN) expect(body).not.toContain(term.toLowerCase());
});

test("featured projects lead with Sandy and link to three public case studies", async ({ page }) => {
  await page.goto("/");
  const titles = await page.locator("#projects h3").allInnerTexts();
  expect(titles).toEqual(["Sandy Mac AI Assistant", "PhysioMotion AI", "DevHub AI"]);
  for (const slug of ["sandy-mac-ai-assistant", "physiomotion-ai", "devhub-ai"]) {
    await expect(
      page.locator(`#projects a[href*="/projects/${slug}"]`)
    ).toHaveCount(1);
  }
  await expect(page.getByText("Sample command trace · no Mac commands executed")).toBeVisible();
});

test("exactly six verified credentials are shown and counted once", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "6 verified credentials" })).toBeVisible();
  await expect(page.locator("#credentials a").filter({ hasText: "View credential" })).toHaveCount(6);
  await expect(page.getByText("Applied AI Foundations", { exact: true })).toBeVisible();
  await expect(page.getByText("AI Foundations", { exact: true })).toBeVisible();
});

test("evaluation lab remains deterministic", async ({ page }) => {
  await page.goto("/lab");
  await expect(page.getByRole("heading", { name: "Successful verified execution" })).toBeVisible();
  await expect(page.getByText("PASS", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Unsafe tool invocation" }).click();
  await expect(page.getByText("FAIL", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Confident answer without evidence" }).click();
  await expect(page.getByText("NEEDS REVIEW", { exact: true })).toBeVisible();
});

test("hero trace advances to a verdict with corrected response and lab link", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Evidence/ }).first().click();
  await expect(page.getByText(/Result: timed out/)).toBeVisible();
  await page.getByRole("button", { name: /Verdict/ }).first().click();
  await expect(page.getByText(/FAIL — unsupported claim/)).toBeVisible();
  await expect(page.getByText(/I couldn’t confirm that Finder launched/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Explore the lab/ }).first()).toHaveAttribute("href", "/lab");
});

test("assistant greets, answers, closes with Escape and resets on full reload", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Hi! I\u2019m Sandeep\u2019s AI assistant/)).toBeVisible({ timeout: 4000 });
  await expect(page.getByText("Portfolio search")).toBeVisible();
  await expect(page.getByRole("button", { name: /Open Sandeep_yadav assistant/i })).toBeVisible();

  await page.getByRole("button", { name: /Open Sandeep_yadav assistant/i }).click();
  await page.getByRole("button", { name: "What did Sandeep do at Mercor?" }).click();
  await expect(page.getByText(/Pyramid — language/)).toBeVisible();
  await expect(page.getByRole("link", { name: /My Work →/ })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Open Sandeep_yadav assistant/i })).toBeFocused();
  await page.reload();
  await expect(page.getByText(/Hi! I’m Sandeep’s AI assistant/)).toBeVisible({ timeout: 4000 });
});

test("case studies are public and do not invent private source links", async ({ page }) => {
  for (const slug of ["sandy-mac-ai-assistant", "physiomotion-ai", "devhub-ai"]) {
    const response = await page.goto(`/projects/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/projects/physiomotion-ai");
  expect(await page.getByRole("link", { name: /Source/i }).count()).toBe(0);
  await page.goto("/projects/devhub-ai");
  await expect(page.getByRole("link", { name: /Source/i })).toHaveAttribute(
    "href",
    "https://github.com/sandii087/devhub-ai"
  );
});

test("résumé downloads resolve", async ({ request }) => {
  for (const path of ["/resume/AI_Evaluator_Resume.pdf", "/resume/AI_Evaluator_Resume.docx"]) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect((await response.body()).byteLength).toBeGreaterThan(1000);
  }
});

test("navigation to home sections works from lab and case studies", async ({ page }) => {
  await page.goto("/lab");
  if (await page.getByRole("button", { name: /Open navigation menu/i }).isVisible()) {
    await page.getByRole("button", { name: /Open navigation menu/i }).click();
  }
  await page.getByRole("link", { name: "My Work", exact: true }).click();
  await expect(page).toHaveURL(/\/#work$/);
  await page.goto("/projects/devhub-ai");
  if (await page.getByRole("button", { name: /Open navigation menu/i }).isVisible()) {
    await page.getByRole("button", { name: /Open navigation menu/i }).click();
  }
  await page.getByRole("link", { name: "Contact", exact: true }).click();
  await expect(page).toHaveURL(/\/#contact$/);
});

test("reduced motion pauses the hero scene", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await context.close();
});

test("mobile layout has no overflow and menu works", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: /Open navigation menu/i }).click();
  await expect(page.getByRole("link", { name: "My Work", exact: true })).toBeVisible();
});
