import { test, expect, type Page } from "@playwright/test";

const FORBIDDEN = ["230+", "github.io", "Class XII", "awaiting deployment approval", "no other projects"];

test("homepage has one headline, primary actions and no stale copy", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(/Sandeep\s+Yadav\./);
  await expect(page.getByText("Software Engineer & Applied AI Developer", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /View my work/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Talk to NEXA/i })).toBeVisible();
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
  const launcher = page.getByRole("button", { name: /Ask NEXA/i });
  await expect(launcher).toBeVisible();
  await expect(launcher).toContainText("Ask NEXA");

  await page.keyboard.press("Control+k");
  const input = page.getByLabel(/Ask NEXA/i);
  await expect(input).toBeVisible();

  const panel = page.getByRole("region", { name: "NEXA assistant" });
  await expect(panel.getByText("NEXA", { exact: true })).toBeVisible();
  await expect(panel.getByText("Intelligent Portfolio Agent", { exact: true })).toBeVisible();
  await expect(panel.getByText("nexa@portfolio:~$")).toBeVisible();
  await expect(panel.getByText(/Hi, I'm NEXA/)).toBeVisible();
  await expect(panel.locator("[data-nexa-avatar]")).toBeVisible();
  await expect(panel.locator("img")).toHaveCount(0);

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
  await expect(page.getByLabel(/Ask NEXA/i)).toBeVisible();
  await page.keyboard.press("Meta+k");
  await expect(page.getByLabel(/Ask NEXA/i)).toBeHidden();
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
  const input = page.getByLabel(/Ask NEXA/i);
  await input.fill("what sandeep yadav can do");
  await input.press("Enter");
  await expect(page.getByText(/Software Engineer specializing in Full-Stack/i).last()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/gemini|local search/i).last()).toBeVisible();
});


/* ---------- V3 agentic portfolio flows ---------- */

async function openAssistant(page: Page) {
  const input = page.getByLabel(/Ask NEXA/i);
  const panel = page.getByRole("region", { name: /NEXA assistant/i });
  const launcher = page.getByRole("button", { name: /Ask NEXA/i });
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const expanded = await launcher.getAttribute("aria-expanded").catch(() => null);
    if (expanded === "true" && (await panel.isVisible().catch(() => false))) break;
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(150);
  }
  await expect(panel).toBeVisible();
  await expect(input).toBeVisible();
  return panel;
}

async function closeAssistant(page: Page) {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("region", { name: /NEXA assistant/i })).toBeHidden();
}

async function openPalette(page: Page) {
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (await dialog.isVisible().catch(() => false)) break;
    await page.keyboard.press("Control+Shift+K");
    await page.waitForTimeout(250);
  }
  await expect(dialog).toBeVisible();
  return dialog;
}

async function askAssistant(page: Page, question: string) {
  const panel = await openAssistant(page);
  const input = page.getByLabel(/Ask NEXA/i);
  const copies = panel.getByRole("button", { name: "Copy NEXA response" });
  const before = await copies.count();
  await input.fill(question);
  await input.press("Enter");
  await expect(copies).toHaveCount(before + 1, { timeout: 30000 });
  return panel;
}

test("recruiter mode maps evidence and explicit gaps without ATS percentages", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/recruiter");
  await expect(page.getByRole("heading", { level: 1, name: "Recruiter Mode" })).toBeVisible();
  await expect(page.getByText(/Transparent evidence mapping — not an ATS/)).toBeVisible();
  await expect(page.getByText(/No ATS score, percentage match, ranking or hiring prediction/i)).toBeVisible();

  const textarea = page.getByLabel(/Paste a job description/i);
  await textarea.fill("short");
  await page.getByRole("button", { name: "Map evidence" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("at least 20 characters");

  await page.getByRole("button", { name: "AI Evaluation Engineer" }).click();
  await page.getByRole("button", { name: "Map evidence" }).click();
  await expect(page.getByText("Evidence brief", { exact: true })).toBeVisible();
  await expect(page.getByText(/with documented evidence/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Suggested technical interview questions" })).toBeVisible();

  await page.getByRole("button", { name: "AI Evaluation Engineer" }).click();
  await textarea.fill(
    "Requirements:\n- Python and FastAPI backend experience\n- Kubernetes and Terraform deployment\n- AI evaluation and agent traces"
  );
  await page.getByRole("button", { name: "Map evidence" }).click();
  await expect(page.getByText(/insufficient evidence/i).first()).toBeVisible();
  await expect(
    page.getByText(/No verified project evidence for this cloud or orchestration technology/i).first()
  ).toBeVisible();

  const bodyText = await page.locator("main").innerText();
  expect(bodyText).not.toMatch(/\d+\s*%/);
  expect(bodyText).not.toMatch(/ATS\s*(score|match)\s*[:=]\s*\d+/i);

  await page.getByRole("button", { name: "Copy summary" }).click();
  await expect(page.getByText("summary copied", { exact: true })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download .md" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("sandeep-yadav-evidence-brief.md");

  await page.getByRole("button", { name: "Clear results" }).click();
  await expect(page.getByText("Evidence brief", { exact: true })).toHaveCount(0);
  await expect(page.locator("main [role=alert]")).toHaveCount(0);

  await page.getByRole("button", { name: "Reset analysis" }).click();
  await expect(textarea).toHaveValue("");
  await expect(page.getByRole("button", { name: "AI Evaluation Engineer" })).toHaveAttribute(
    "aria-pressed",
    "false"
  );

  await page.reload();
  await expect(page.getByText("Evidence brief", { exact: true })).toHaveCount(0);
});

test("evaluation lab exposes 24 synthetic scenarios, comparison, custom traces and report export", async ({ page }) => {
  await page.goto("/lab");
  await expect(page.getByText("Showing 24 of 24 synthetic scenarios")).toBeVisible();

  const scenarioGroup = page.getByRole("group", { name: "Synthetic scenarios" });
  expect(await scenarioGroup.getByRole("button").count()).toBe(24);
  await page.locator("#lab-verdict").selectOption("fail");
  const failCount = await scenarioGroup.getByRole("button").count();
  expect(failCount).toBeGreaterThan(0);
  expect(failCount).toBeLessThan(24);
  await page.getByRole("button", { name: "reset filters" }).click();
  await expect(page.getByText("Showing 24 of 24 synthetic scenarios")).toBeVisible();

  await page.getByRole("tab", { name: "Compare" }).click();
  await expect(page.getByRole("heading", { name: "Side-by-side comparison" })).toBeVisible();
  await expect(page.getByText("Structural differences")).toBeVisible();
  await page.locator("#compare-b").selectOption("verified-execution");
  await expect(page.getByText("No rule-trace checks differ between these scenarios.")).toBeVisible();

  await page.getByRole("tab", { name: "Custom trace" }).click();
  await expect(page.getByRole("heading", { name: "Evaluate a custom synthetic trace" })).toBeVisible();
  await page.getByLabel(/User request/).fill("Check order A-1 status.");
  await page.getByLabel(/AI response/).fill("Order A-1 shipped.");
  await page.getByLabel(/Evidence lines/).fill("Order A-1 status is shipped.");
  await page.getByRole("button", { name: "Evaluate trace" }).click();
  await expect(page.getByRole("heading", { name: "Custom trace", exact: true })).toBeVisible();
  await expect(page.getByText("NEEDS REVIEW", { exact: true })).toBeVisible();

  await page.getByLabel("claims grounded").selectOption("true");
  await page.getByLabel("answer correct").selectOption("true");
  await page.getByRole("button", { name: "Evaluate trace" }).click();
  await expect(page.getByText("PASS", { exact: true })).toBeVisible();
  await expect(page.getByText("NEEDS REVIEW", { exact: true })).toHaveCount(0);

  await page.getByLabel(/Tool arguments/).fill("[1,2]");
  await page.getByRole("button", { name: "Evaluate trace" }).click();
  await expect(page.locator("main ul[role=alert]")).toContainText("flat JSON object");

  await page.getByRole("tab", { name: "Report export" }).click();
  await expect(page.getByRole("heading", { name: "Deterministic evaluation report" })).toBeVisible();
  const preview = page.locator("pre");
  await expect(preview).toContainText("Synthetic demonstration data");
  await expect(preview).toContainText("Scenarios: 24");
  await page.locator("#report-format").selectOption("json");
  await expect(preview).toContainText('"repeatable": true');
  await expect(preview).toContainText('"total": 24');

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download report" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("agent-evaluation-report.json");
});

test("command palette navigates to pages and opens the assistant", async ({ page }) => {
  await page.goto("/");
  const dialog = await openPalette(page);
  const input = dialog.getByPlaceholder(/Jump to a section/);
  await input.fill("recruiter");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/recruiter$/);
  await expect(page.getByRole("heading", { level: 1, name: "Recruiter Mode" })).toBeVisible();

  const dialogAgain = await openPalette(page);
  await dialogAgain.getByPlaceholder(/Jump to a section/).fill("assistant");
  await dialogAgain.getByRole("button", { name: /Ask NEXA/ }).click();
  await expect(page.getByLabel(/Ask NEXA/i)).toBeVisible();
});

test("assistant reports provider honesty, real activity and supports copy, maximize and stop/retry", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const panel = await askAssistant(page, "What can Sandy do?");
  await expect(panel.getByText(/Rival A2A \/ Gemini when configured/)).toBeVisible();
  await expect(panel.getByText("local search", { exact: true }).first()).toBeVisible();
  await expect(panel.getByText(/allowlisted actions/i).first()).toBeVisible();

  await panel.getByText(/Activity \(\d+ steps\)/).click();
  await expect(panel.getByText(/32 tools registered/)).toBeVisible();
  await expect(panel.getByText(/input-validation/)).toBeVisible();

  await panel.getByRole("button", { name: "Copy NEXA response" }).last().click();
  await expect(panel.getByText("copied", { exact: true })).toBeVisible();

  await panel.getByRole("button", { name: "Maximize NEXA" }).click();
  await expect(panel.getByRole("button", { name: "Minimize NEXA" })).toBeVisible();
  await panel.getByRole("button", { name: "Minimize NEXA" }).click();

  let hold = true;
  await page.route("**/api/ask", async (route) => {
    if (hold) await new Promise((resolve) => setTimeout(resolve, 1800));
    try {
      await route.continue();
    } catch {
      // Request may already have been aborted by the Stop button.
    }
  });
  const input = page.getByLabel(/Ask NEXA/i);
  await input.fill("What is Sandy?");
  await input.press("Enter");
  await expect(panel.getByText(/NEXA is thinking…/)).toBeVisible();
  await expect(panel.locator("[data-nexa-avatar]")).toHaveAttribute("data-processing", "true");
  await panel.getByRole("button", { name: /Stop/ }).click();
  await expect(panel.getByText(/Request stopped before a response/)).toBeVisible();
  await expect(panel.getByText("stopped", { exact: true })).toBeVisible();
  await expect(panel.locator("[data-nexa-avatar]")).toHaveAttribute("data-processing", "false");

  hold = false;
  await page.unroute("**/api/ask");
  const retry = panel.getByRole("button", { name: /Retry/ });
  await expect(retry).toBeEnabled();
  await retry.click();
  await expect(panel.getByText(/allowlisted/i).last()).toBeVisible({ timeout: 15000 });
  await expect(panel.getByText("stopped", { exact: true })).toHaveCount(0);
});

test("assistant actions control the 3D scene and manual input overrides them", async ({ page }) => {
  await page.goto("/");
  await askAssistant(page, "Pause the 3D scene");
  const scene = page.locator("#top [data-scene-paused]").first();
  await expect(scene).toHaveAttribute("data-scene-paused", "true");

  await closeAssistant(page);
  const canvas = page.locator("#top canvas").first();
  await canvas.dispatchEvent("pointerdown", { pointerId: 1, clientX: 20, clientY: 20, button: 0 });
  await expect(scene).toHaveAttribute("data-scene-paused", "false");

  await askAssistant(page, "Highlight the 3D scene amber");
  await expect(scene).toHaveAttribute("data-scene-highlight", "amber");
  await askAssistant(page, "Slow down the 3D scene");
  await expect(scene).toHaveAttribute("data-scene-speed", "0.67");
  await askAssistant(page, "Reset the 3D view");
  await expect(scene).toHaveAttribute("data-scene-speed", "1");
  await expect(scene).toHaveAttribute("data-scene-highlight", "emerald");
  await expect(scene).toHaveAttribute("data-scene-paused", "false");
});

test("assistant actions control the technology sphere and manual input overrides them", async ({ page }) => {
  await page.goto("/");
  await askAssistant(page, "Pause the technology sphere");
  const sphere = page.getByRole("group", { name: /technology sphere/i });
  await sphere.scrollIntoViewIfNeeded();
  const python = sphere.getByRole("button", { name: "Python", exact: true });
  await expect(page.getByRole("button", { name: "resume rotation" })).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(150);
  const frozen = await python.getAttribute("style");
  await page.waitForTimeout(650);
  expect(await python.getAttribute("style")).toBe(frozen);

  await closeAssistant(page);
  let box = await sphere.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 110, box.y + box.height / 2 + 50, { steps: 8 });
    await page.mouse.up();
  }
  await expect(page.getByRole("button", { name: "pause rotation" })).toHaveAttribute("aria-pressed", "false");

  await askAssistant(page, "Rotate the technology sphere left slowly");
  await expect(sphere).toHaveAttribute("data-ai-rotation", "left:0.5");
  await closeAssistant(page);
  box = await sphere.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 90, box.y + box.height / 2 - 40, { steps: 6 });
    await page.mouse.up();
  }
  await expect(sphere).toHaveAttribute("data-ai-rotation", "none");

  await askAssistant(page, "Highlight Python skills");
  await expect(sphere).toHaveAttribute("data-focused", "Python");
  await expect(page.locator("#stack").getByRole("heading", { name: "Python", exact: true })).toBeVisible();

  await askAssistant(page, "Reset the 3D view");
  await expect(sphere).toHaveAttribute("data-focused", "");
  await expect(sphere).toHaveAttribute("data-ai-rotation", "none");
  await expect(page.locator("#stack").getByRole("heading", { name: "Python", exact: true })).toHaveCount(0);
});

test("assistant highlight action marks a project card and manual input clears it", async ({ page }) => {
  await page.goto("/");
  await askAssistant(page, "Show DevHub");
  const card = page.locator('[data-project-card="devhub-ai"]');
  await expect(card).toHaveAttribute("data-ai-highlighted", "true");
  await closeAssistant(page);
  await card.dispatchEvent("pointerdown", { pointerId: 1, clientX: 10, clientY: 10 });
  await expect(card).toHaveAttribute("data-ai-highlighted", "false");
});

test("assistant can open an approved project case study", async ({ page }) => {
  await page.goto("/");
  await openAssistant(page);
  const input = page.getByLabel(/Ask NEXA/i);
  await input.fill("Open PhysioMotion");
  await input.press("Enter");
  await expect(page).toHaveURL(/\/projects\/physiomotion-ai$/, { timeout: 15000 });
  await expect(page.getByRole("heading", { level: 1, name: "PhysioMotion AI" })).toBeVisible();
});

test("project cards and case studies show conceptual architecture diagrams", async ({ page }) => {
  await page.goto("/");
  const devhubDiagram = page.locator('#projects figure[aria-label="DevHub AI architecture"]');
  await devhubDiagram.scrollIntoViewIfNeeded();
  await expect(devhubDiagram).toBeVisible();
  await expect(devhubDiagram).toContainText("Interactive architecture diagram");
  await devhubDiagram.getByRole("button", { name: /Bounded AI drafting/ }).click();
  await expect(devhubDiagram).toContainText("store=false");

  for (const [slug, title] of [
    ["sandy-mac-ai-assistant", "Sandy Mac AI Assistant architecture"],
    ["physiomotion-ai", "PhysioMotion AI architecture"],
    ["devhub-ai", "DevHub AI architecture"],
  ] as const) {
    await page.goto(`/projects/${slug}`);
    const figure = page.locator(`figure[aria-label="${title}"]`);
    await expect(figure).toBeVisible();
    await expect(figure).toContainText("Interactive architecture diagram");
    await expect(figure).toContainText("Conceptual architecture from the verified project description");
  }

  await page.goto("/projects/devhub-ai");
  const devhubCaseFigure = page.locator('figure[aria-label="DevHub AI architecture"]');
  await devhubCaseFigure.getByRole("button", { name: /PostgreSQL store/ }).click();
  await expect(devhubCaseFigure).toContainText("verified reachable");
});

test("Sandy case study includes a synthetic command-trace simulator with no device execution", async ({ page }) => {
  await page.goto("/projects/sandy-mac-ai-assistant");
  const simulator = page.locator("div.glass").filter({ hasText: "Synthetic command-trace simulator" });
  await expect(simulator.getByText("Synthetic command-trace simulator")).toBeVisible();
  await expect(simulator.getByText("No device commands executed")).toBeVisible();
  await expect(simulator).toContainText("never executes Mac commands");

  await simulator.getByRole("button", { name: "Simulate: Run shell command" }).click();
  await expect(simulator.getByText(/allowlist: refused/)).toBeVisible();
  await expect(simulator.getByText(/simulated refusal/)).toBeVisible();

  await simulator.getByRole("button", { name: "Simulate: Set volume to 40%" }).click();
  await expect(simulator.getByText(/allowlist: approved/)).toBeVisible();
  await expect(simulator.getByText(/simulated · no macOS command was sent/)).toBeVisible();
  await expect(simulator).toContainText("Parser tests: 5/5 pass locally");
});

test("public GitHub activity section loads live data or an honest fallback", async ({ page }) => {
  await page.goto("/");
  const github = page.locator("#github");
  await github.scrollIntoViewIfNeeded();
  await expect(github.getByRole("heading", { name: "Public repository activity." })).toBeVisible();
  await expect(github.locator('a[href="https://github.com/sandii087"]').first()).toBeVisible();
  const repoLinks = github.locator('a[href^="https://github.com/sandii087/"]');
  const unavailable = github.getByText(/GitHub metadata unavailable|GitHub rate limit reached|could not be loaded right now/);
  await expect
    .poll(async () => (await repoLinks.count()) > 0 || (await unavailable.count()) > 0, { timeout: 15000 })
    .toBe(true);
  const text = await github.innerText();
  if (/Live public API/i.test(text)) expect(text).toMatch(/public repositories only/i);
});
