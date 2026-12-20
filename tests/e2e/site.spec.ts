import { test, expect } from "@playwright/test";

const FORBIDDEN = ["230+", "github.io", "Class XII", "awaiting deployment approval", "no other projects"];

test("homepage has one headline, primary actions and no stale copy", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(/Sandeep\s+Yadav\./);
  await expect(page.getByText("Software Engineer & Applied AI Developer", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /View my work/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Ask my AI assistant/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Résumé/i }).first()).toBeVisible();

  const body = (await page.locator("body").innerText()).toLowerCase();
  for (const term of FORBIDDEN) expect(body).not.toContain(term.toLowerCase());
});

test("hero shows no failure, timeout or unsupported-claim demo", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("#top");
  await expect(hero.getByText(/FAIL/i)).toHaveCount(0);
  await expect(hero.getByText(/Result: timed out/i)).toHaveCount(0);
  await expect(hero.getByText(/Missing evidence/i)).toHaveCount(0);
  await expect(hero.getByText(/unsupported claim/i)).toHaveCount(0);
  await expect(hero.getByText(/Corrected response/i)).toHaveCount(0);
});

test("3D hero renders and the scene changes between frames", async ({ page }) => {
  await page.goto("/");
  const canvas = page.locator("#top canvas").first();
  await expect(canvas).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(800);
  const first = await canvas.screenshot();
  await page.waitForTimeout(1200);
  const second = await canvas.screenshot();
  expect(Buffer.compare(first, second)).not.toBe(0);

  // pointer interaction should not break rendering
  await page.mouse.move(1000, 300);
  await page.waitForTimeout(400);
  await page.mouse.move(300, 600);
  await page.waitForTimeout(400);
  await expect(canvas).toBeVisible();
});

test("glass portrait tilts with the pointer and returns to rest", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("#about figure .glass").first();
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.8);
  await expect(card).toHaveAttribute("style", /rotateX\(-?\d+(\.\d+)?deg\) rotateY\(-?\d+(\.\d+)?deg\)/);
  await page.mouse.move(10, 10);
  await expect(card).toHaveAttribute("style", /rotateX\(0deg\) rotateY\(0deg\)/);
});

test("technology sphere auto-rotates, drags and reveals technology details", async ({ page }) => {
  await page.goto("/");
  const sphere = page.getByRole("group", { name: /technology sphere/i });
  await sphere.scrollIntoViewIfNeeded();
  const python = sphere.getByRole("button", { name: "Python", exact: true });

  const before = await python.getAttribute("style");
  await page.waitForTimeout(700);
  const after = await python.getAttribute("style");
  expect(after).not.toBe(before);

  const box = await sphere.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 60, { steps: 8 });
    await page.mouse.up();
  }
  const dragged = await python.getAttribute("style");
  expect(dragged).not.toBe(after);

  await page.locator("#stack").getByRole("button", { name: "Python", exact: true }).last().click();
  await expect(page.getByRole("heading", { name: "Python", exact: true })).toBeVisible();
  await expect(page.getByText(/DevHub AI backend, evaluation scripts/)).toBeVisible();
});

test("stack list is rendered from the shared data source", async ({ page }) => {
  await page.goto("/");
  const stack = page.locator("#stack");
  await stack.scrollIntoViewIfNeeded();
  await expect(stack.getByText("Languages", { exact: true })).toBeVisible();
  await expect(stack.getByRole("button", { name: "PostgreSQL", exact: true }).first()).toBeVisible();
  await expect(stack.getByText(/drag to rotate/i)).toBeVisible();
});

test("featured projects lead with Sandy and link to three public case studies", async ({ page }) => {
  await page.goto("/");
  const titles = await page.locator("#projects h3").allInnerTexts();
  expect(titles).toEqual(["Sandy Mac AI Assistant", "PhysioMotion AI", "DevHub AI"]);
  for (const slug of ["sandy-mac-ai-assistant", "physiomotion-ai", "devhub-ai"]) {
    await expect(page.locator(`#projects a[href*="/projects/${slug}"]`)).toHaveCount(1);
  }
  await expect(page.getByText("Sample command trace · no Mac commands executed")).toBeVisible();
});

test("DevHub launches the original Render deployment and PhysioMotion opens", async ({ page }) => {
  await page.goto("/");
  const devhub = page.locator('#projects a[href="https://devhub-ai-z6gw.onrender.com/"]');
  await expect(devhub).toHaveCount(1);
  await expect(devhub).toHaveAttribute("target", "_blank");
  await expect(page.locator('#projects a[href="https://physiomotion-ai-nine.vercel.app"]')).toHaveCount(1);
  await expect(page.locator("#projects a[href*='devhub-ai-workspace']")).toHaveCount(0);
});

test("exactly two résumé buttons point to the same official PDF", async ({ page }) => {
  await page.goto("/");
  const links = page.locator('a[href="/resume/Sandeep_Yadav_Software_Engineer.pdf"]');
  await expect(links).toHaveCount(2);
  await expect(page.locator('header a[href="/resume/Sandeep_Yadav_Software_Engineer.pdf"]')).toHaveCount(1);
  await expect(page.locator('#contact a[href="/resume/Sandeep_Yadav_Software_Engineer.pdf"]')).toHaveCount(1);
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

test("assistant opens with keyboard, answers, keeps context and closes with Escape", async ({ page }) => {
  await page.goto("/");
  const launcher = page.getByRole("button", { name: /Ask my assistant/i });
  await expect(launcher).toBeVisible();
  await expect(launcher).toContainText("Ask my assistant");

  await page.keyboard.press("Control+k");
  const input = page.getByLabel(/Ask Sandeep's AI assistant/i);
  await expect(input).toBeVisible();

  await input.fill("What did Sandeep do at Mercor?");
  await input.press("Enter");
  await expect(page.getByText(/Mercor/).last()).toBeVisible();
  await expect(page.getByText(/thinking…/)).toHaveCount(0);

  await input.fill("Tell me more");
  await input.press("Enter");
  await expect(page.getByText(/more on this/i)).toBeVisible();

  await input.fill("help");
  await input.press("Enter");
  await expect(page.getByText(/Commands: help/)).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(input).toBeHidden();
});

test("Cmd+K on macOS-style shortcut toggles the assistant", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Meta+k");
  await expect(page.getByLabel(/Ask Sandeep's AI assistant/i)).toBeVisible();
  await page.keyboard.press("Meta+k");
  await expect(page.getByLabel(/Ask Sandeep's AI assistant/i)).toBeHidden();
});

test("case studies are public and do not invent private source links", async ({ page }) => {
  for (const slug of ["sandy-mac-ai-assistant", "physiomotion-ai", "devhub-ai"]) {
    const response = await page.goto(`/projects/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/projects/physiomotion-ai");
  await expect(page.getByRole("link", { name: /Source/i })).toHaveAttribute(
    "href",
    "https://github.com/sandii087/PhysioMotion-AI"
  );
  await page.goto("/projects/devhub-ai");
  await expect(page.getByRole("link", { name: /Source/i })).toHaveAttribute(
    "href",
    "https://github.com/sandii087/devhub-ai"
  );
});

test("résumé download resolves", async ({ request }) => {
  const response = await request.get("/resume/Sandeep_Yadav_Software_Engineer.pdf");
  expect(response.status()).toBe(200);
  expect((await response.body()).byteLength).toBeGreaterThan(1000);
});

test("navigation to home sections works from lab and case studies", async ({ page }) => {
  await page.goto("/lab");
  if (await page.getByRole("button", { name: /Open navigation menu/i }).isVisible()) {
    await page.getByRole("button", { name: /Open navigation menu/i }).click();
  }
  await page.getByRole("link", { name: /experience/i }).first().click();
  await expect(page).toHaveURL(/\/#work$/);
  await page.goto("/projects/devhub-ai");
  if (await page.getByRole("button", { name: /Open navigation menu/i }).isVisible()) {
    await page.getByRole("button", { name: /Open navigation menu/i }).click();
  }
  await page.getByRole("link", { name: /contact/i }).first().click();
  await expect(page).toHaveURL(/\/#contact$/);
});

test("reduced motion still renders a usable hero", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#top canvas").first()).toBeVisible({ timeout: 15000 });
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
  await expect(page.getByRole("link", { name: /experience/i }).first()).toBeVisible();
});

test("no console errors on the homepage", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  await page.waitForTimeout(2500);
  const relevant = errors.filter((e) => !/favicon|Download the React DevTools/i.test(e));
  expect(relevant).toEqual([]);
});

test("homepage shows the compact evaluation lab teaser, not the full panel", async ({ page }) => {
  await page.goto("/");
  const lab = page.locator("#lab");
  await expect(lab.getByRole("heading", { name: "AI Agent Evaluation Lab" })).toBeVisible();
  await expect(lab.getByText("Agent behaviour and tool execution")).toBeVisible();
  await expect(lab.getByText("Hallucination and unsupported claim detection")).toBeVisible();
  await expect(lab.getByText("Evidence-based evaluation and regression testing")).toBeVisible();
  await expect(lab.getByRole("link", { name: /Explore Interactive Lab/i })).toHaveAttribute("href", "/lab");
  // The interactive trace panel must live only on /lab
  await expect(lab.getByText("Rule trace")).toHaveCount(0);
});

test("lab uses tri-state checks and never claims tool success without a tool", async ({ page }) => {
  await page.goto("/lab");
  await page.getByRole("button", { name: "Confident answer without evidence" }).click();
  await expect(page.getByText("No tool was invoked for this request.")).toBeVisible();
  await expect(page.getByText("n/a").first()).toBeVisible();
  await expect(page.getByText("Recommended correction")).toBeVisible();
  await expect(page.getByText("Synthetic demo data")).toBeVisible();
});

test("assistant answers a naturally phrased question via fallback or gemini", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const input = page.getByLabel(/Ask Sandeep's AI assistant/i);
  await input.fill("what sandeep yadav can do");
  await input.press("Enter");
  await expect(page.getByText(/Software Engineer specializing in Full-Stack/i).last()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/gemini|local search/i).last()).toBeVisible();
});
