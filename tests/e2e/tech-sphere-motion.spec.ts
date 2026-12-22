import { expect, test } from "@playwright/test";

const SPHERE = '[role="group"][aria-label*="technology sphere" i]';

// Always keep the recording so the motion can be reviewed after the run.
test.use({ video: { mode: "on", size: { width: 1280, height: 720 } } });

test("records idle, rotation, dragging, category selection and technology focus", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/");
  const sphere = page.locator(SPHERE);
  await sphere.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);

  const box = await sphere.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const drag = async (dx: number, dy: number, steps: number) => {
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + dx, cy + dy, { steps });
    await page.mouse.up();
    await page.waitForTimeout(600);
  };

  await page.waitForTimeout(2500); // idle composition
  await drag(140, 40, 14); // slow drag
  await drag(-220, -70, 3); // fast drag with inertia
  await page.waitForTimeout(900);
  await drag(60, 120, 10); // direction change
  await page.getByRole("button", { name: "AI & Agents", exact: true }).click();
  // Clicking the category can scroll the globe off-screen (which pauses the
  // viewport-gated loop), so bring it back before inspecting the constellation.
  await sphere.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2200); // category transition and hold
  await page.locator('[data-tech-tile][data-visible="true"]').first().click();
  await page.waitForTimeout(2200); // focus + details panel
  await page.waitForTimeout(800);
});
