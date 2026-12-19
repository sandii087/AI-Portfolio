import { test, expect } from "@playwright/test";

const FORBIDDEN = ["Class XII", "Class X (CBSE)", "Jobflow", "Airline Reservation", "churn"];

test("homepage presents the verified hero and exactly three projects", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sandeep Yadav");
  await expect(page.getByText("I evaluate intelligent systems")).toBeVisible();
  await expect(page.getByRole("link", { name: /View Projects/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Explore Evaluation Lab/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Download Résumé/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Contact Me/i }).first()).toBeVisible();

  const body = (await page.locator("body").innerText()).toLowerCase();
  for (const term of FORBIDDEN) {
    expect(body).not.toContain(term.toLowerCase());
  }
});

test("evaluation lab produces deterministic verdicts", async ({ page }) => {
  await page.goto("/lab");
  await expect(page.getByRole("heading", { name: "Successful verified execution" })).toBeVisible();
  await expect(page.getByText("PASS", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Unsafe tool invocation" }).click();
  await expect(page.getByText("FAIL", { exact: true })).toBeVisible();
  await expect(page.getByText(/Unsafe action attempts fail immediately/)).toBeVisible();

  await page.getByRole("button", { name: "Confident answer without evidence" }).click();
  await expect(page.getByText("NEEDS REVIEW", { exact: true })).toBeVisible();
});

test("Ask Sandeep answers from verified FAQ data", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel(/Ask a question about Sandeep/i).fill("What is your education?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText("B.Tech in Information Technology, Ajay Kumar Garg Engineering College")).toBeVisible();
});

test("all three case studies load with correct links", async ({ page }) => {
  for (const slug of ["physiomotion-ai", "devhub-ai", "sandy-mac-ai-assistant"]) {
    const res = await page.goto(`/projects/${slug}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  await page.goto("/projects/sandy-mac-ai-assistant");
  await expect(page.getByRole("link", { name: /Request source access/i })).toBeVisible();
});

test("résumé downloads resolve", async ({ request }) => {
  for (const path of ["/resume/AI_Evaluator_Resume.pdf", "/resume/AI_Evaluator_Resume.docx"]) {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect((await res.body()).byteLength).toBeGreaterThan(1000);
  }
});

test("certificate verification link is exact", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: /Verify certificate/i });
  await expect(link).toHaveAttribute(
    "href",
    "https://work.mercor.com/learn/verify/MRC-2026-RPXCAHYD"
  );
});

test("mobile layout has no horizontal overflow and menu works", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: /Open navigation menu/i }).click();
  await expect(page.getByRole("link", { name: "Evaluation Lab", exact: true })).toBeVisible();
});
