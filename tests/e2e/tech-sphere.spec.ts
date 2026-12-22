import { expect, test, type Page } from "@playwright/test";

const SPHERE = '[role="group"][aria-label*="technology sphere" i]';
const VIEWPORTS = [320, 390, 768, 1024, 1440, 1920];
const TESTING_TECHNOLOGIES = [
  "Playwright",
  "pytest",
  "Vitest",
  "Unit Testing",
  "API Testing",
  "Debugging",
  "Quality Assurance",
];

type Audit = {
  visibleCount: number;
  settledCount: number;
  names: string[];
  outside: string[];
  overlaps: string[];
  horizontalOverflow: number;
};

/**
 * Validates the complete rendered rectangle of every visible tile against the
 * circular boundary, checks pairwise overlap and records names/counts.
 */
async function audit(page: Page): Promise<Audit> {
  return page.evaluate(() => {
    const container = document.querySelector(
      '[role="group"][aria-label*="technology sphere" i]'
    ) as HTMLElement;
    const box = container.getBoundingClientRect();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const radius = Math.min(box.width, box.height) / 2;
    const tiles = [...container.querySelectorAll<HTMLElement>("[data-tech-tile]")].filter(
      (tile) => Number(getComputedStyle(tile).opacity) > 0.15
    );
    const rects = tiles.map((tile) => {
      const rect = tile.getBoundingClientRect();
      return {
        name: tile.dataset.techName ?? "",
        x1: rect.left,
        y1: rect.top,
        x2: rect.right,
        y2: rect.bottom,
      };
    });
    const outside = rects
      .filter(
        (rect) =>
          Math.hypot(
            Math.abs((rect.x1 + rect.x2) / 2 - cx) + (rect.x2 - rect.x1) / 2,
            Math.abs((rect.y1 + rect.y2) / 2 - cy) + (rect.y2 - rect.y1) / 2
          ) >
          radius + 0.5
      )
      .map((rect) => rect.name);
    const overlaps: string[] = [];
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i];
        const b = rects[j];
        if (a.x2 - 0.5 > b.x1 && b.x2 - 0.5 > a.x1 && a.y2 - 0.5 > b.y1 && b.y2 - 0.5 > a.y1) {
          overlaps.push(`${a.name} / ${b.name}`);
        }
      }
    }
    return {
      visibleCount: rects.length,
      // Fully faded-in tiles: the stable set, excluding crossfades.
      settledCount: tiles.filter((tile) => Number(getComputedStyle(tile).opacity) > 0.9).length,
      names: rects.map((rect) => rect.name),
      outside,
      overlaps,
      horizontalOverflow:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

async function drag(page: Page, dx: number, dy: number, steps = 8) {
  const sphere = page.locator(SPHERE);
  const box = await sphere.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + dx, cy + dy, { steps });
  await page.mouse.up();
  await page.waitForTimeout(500);
}

async function visibleTransforms(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const entries: Record<string, string> = {};
    document.querySelectorAll<HTMLElement>("[data-tech-tile]").forEach((tile) => {
      if (Number(getComputedStyle(tile).opacity) > 0.15) {
        entries[tile.dataset.techName ?? ""] = tile.style.transform;
      }
    });
    return entries;
  });
}

async function waitForGlobe(page: Page) {
  // The animation loop publishes the visible tile count once it has painted.
  await expect(page.locator(SPHERE)).toHaveAttribute("data-visible-tiles", /[1-9]\d*/, {
    timeout: 20_000,
  });
}

async function openStack(page: Page) {
  await page.goto("/");
  const sphere = page.locator(SPHERE);
  await sphere.scrollIntoViewIfNeeded();
  await waitForGlobe(page);
  await page.waitForTimeout(400);
  return sphere;
}

test("technology globe stays contained, readable and stable across viewports and a full rotation", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("/");
  const sphere = page.locator(SPHERE);
  await sphere.scrollIntoViewIfNeeded();

  for (const width of VIEWPORTS) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 900 });
    await sphere.scrollIntoViewIfNeeded();
    await waitForGlobe(page);
    await page.waitForTimeout(400);

    let result = await audit(page);
    expect(result.horizontalOverflow, `horizontal overflow at ${width}px`).toBe(0);
    expect(result.outside, `tiles outside the boundary at ${width}px`).toEqual([]);
    expect(result.overlaps, `overlapping tiles at ${width}px`).toEqual([]);
    expect(result.settledCount, `tile count at ${width}px`).toBeGreaterThanOrEqual(3);
    expect(result.settledCount, `tile count at ${width}px`).toBeLessThanOrEqual(
      width < 640 ? 5 : 8
    );

    // Full turn in alternating directions with fast and slow drags.
    for (let step = 0; step < 8; step += 1) {
      await drag(
        page,
        step % 2 === 0 ? 120 : -80,
        ((step % 3) - 1) * 30,
        step % 3 === 0 ? 3 : 12
      );
      result = await audit(page);
      expect(result.outside, `outside at ${width}px step ${step}`).toEqual([]);
      expect(result.overlaps, `overlap at ${width}px step ${step}`).toEqual([]);
    }
  }
});

test("globe pauses on hover and does not jitter or flicker while paused", async ({ page }) => {
  await openStack(page);
  const sphere = page.locator(SPHERE);
  const box = await sphere.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(400);

  const first = await visibleTransforms(page);
  await page.waitForTimeout(900);
  const second = await visibleTransforms(page);
  expect(second).toEqual(first);
  expect(Object.keys(second).length).toBeGreaterThanOrEqual(3);

  // Leaving the globe resumes the slow automatic rotation.
  await page.mouse.move(5, 5);
  await page.waitForTimeout(900);
  const third = await visibleTransforms(page);
  expect(third).not.toEqual(second);
});

test("selecting a technology stops rotation and opens the details panel", async ({ page }) => {
  const sphere = await openStack(page);
  // Hover pauses the globe so the tile is stable when clicked.
  const box = await sphere.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(400);
  const tile = page.locator('[data-tech-tile][data-visible="true"]').first();
  const name = await tile.getAttribute("data-tech-name");
  expect(name).toBeTruthy();
  await tile.click();
  await page.waitForTimeout(2200);

  await expect(page.getByRole("heading", { name: name as string, exact: true })).toBeVisible();
  const selectedTile = page.locator(`[data-tech-tile][data-tech-name="${name}"]`);
  const before = await selectedTile.evaluate((el) => el.style.transform);
  await page.waitForTimeout(800);
  const after = await selectedTile.evaluate((el) => el.style.transform);
  expect(after).toBe(before);
});

test("category selection filters the globe to that category", async ({ page }) => {
  await openStack(page);
  await page.getByRole("button", { name: "Testing", exact: true }).click();
  // On phones the category list sits below the globe; bring it back on screen
  // so the (viewport-gated) animation loop is running when we audit.
  await page.locator(SPHERE).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);
  const result = await audit(page);
  expect(result.visibleCount).toBeGreaterThan(0);
  for (const name of result.names) expect(TESTING_TECHNOLOGIES).toContain(name);
  expect(result.outside).toEqual([]);
  expect(result.overlaps).toEqual([]);

  await page.getByRole("button", { name: "clear", exact: true }).click();
  await page.waitForTimeout(500);
  await expect(page.getByRole("button", { name: "Testing", exact: true })).toHaveAttribute(
    "aria-pressed",
    "false"
  );
});

test("keyboard rotates the globe and list view exposes every technology", async ({ page }) => {
  await openStack(page);
  const sphere = page.locator(SPHERE);
  await sphere.focus();
  const tile = page.locator("[data-tech-tile]").first();
  const before = await tile.evaluate((el) => el.style.transform);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(250);
  const after = await tile.evaluate((el) => el.style.transform);
  expect(after).not.toBe(before);

  await page.getByRole("button", { name: "list view" }).click();
  await expect(page.locator("#stack ul li button")).toHaveCount(44);
});

test("reduced motion keeps the globe stationary", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStack(page);
  const first = await visibleTransforms(page);
  await page.waitForTimeout(1000);
  const second = await visibleTransforms(page);
  expect(second).toEqual(first);
});
