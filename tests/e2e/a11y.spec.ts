import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const IMPACT = ["serious", "critical"] as const;

for (const path of ["/", "/lab", "/projects/devhub-ai", "/projects/sandy-mac-ai-assistant", "/recruiter"]) {
  test(`${path} has no serious or critical accessibility violations`, async ({ page }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const violations = results.violations.filter((v) => IMPACT.includes(v.impact as (typeof IMPACT)[number]));
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`),
      "serious/critical violations"
    ).toEqual([]);
  });
}
