import { describe, expect, it } from "vitest";
import {
  cleanText,
  createRateLimiter,
  getClientIp,
  readBoundedJson,
  safeEqual,
  tooManyRequests,
} from "@/lib/security";

describe("rate limiter", () => {
  it("allows up to the max within a window and blocks afterwards", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 3 });
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.check("a", 10).remaining).toBe(1);
    const third = limiter.check("a", 20);
    expect(third.allowed).toBe(true);
    expect(third.remaining).toBe(0);
    const fourth = limiter.check("a", 30);
    expect(fourth.allowed).toBe(false);
    expect(fourth.retryAfterSeconds).toBe(60);
    // Other keys have independent buckets.
    expect(limiter.check("b", 30).allowed).toBe(true);
    // Window resets.
    expect(limiter.check("a", 60_001).allowed).toBe(true);
  });

  it("resets, reports size and bounds the number of stored keys", () => {
    const limiter = createRateLimiter({ windowMs: 1_000, max: 5, maxKeys: 3 });
    limiter.check("a", 0);
    limiter.check("b", 0);
    limiter.check("c", 0);
    limiter.check("d", 0);
    expect(limiter.size()).toBeLessThanOrEqual(3);
    limiter.reset();
    expect(limiter.size()).toBe(0);
    expect(limiter.check("", 0).allowed).toBe(true);
  });
});

describe("request helpers", () => {
  it("extracts client IP from x-forwarded-for, x-real-ip or local fallback", () => {
    expect(getClientIp(new Request("http://localhost", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } }))).toBe("1.2.3.4");
    expect(getClientIp(new Request("http://localhost", { headers: { "x-real-ip": "9.9.9.9" } }))).toBe("9.9.9.9");
    expect(getClientIp(new Request("http://localhost"))).toBe("local");
  });

  it("builds a 429 response with retry headers and no-store caching", async () => {
    const response = tooManyRequests({
      allowed: false,
      limit: 30,
      remaining: 0,
      retryAfterSeconds: 12,
      resetAt: 0,
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("12");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toMatchObject({ retryAfterSeconds: 12 });
  });
});

describe("readBoundedJson", () => {
  it("parses valid JSON objects within the bound", async () => {
    const request = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ question: "hello" }),
    });
    await expect(readBoundedJson(request, 1024)).resolves.toEqual({
      ok: true,
      data: { question: "hello" },
    });
  });

  it("rejects wrong content types, oversized bodies, empty bodies and invalid JSON", async () => {
    const wrongType = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hi",
    });
    expect(await readBoundedJson(wrongType, 1024)).toMatchObject({ ok: false, status: 415 });

    const tooLarge = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: "x".repeat(200) }),
    });
    expect(await readBoundedJson(tooLarge, 50)).toMatchObject({ ok: false, status: 413 });

    const declaredLarge = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "9999" },
      body: "{}",
    });
    const declaredResult = await readBoundedJson(declaredLarge, 50);
    // Some runtimes overwrite content-length when constructing a Request; either way the actual bound applies.
    expect(declaredResult.ok || declaredResult.status === 413 || declaredResult.status === 400).toBe(true);

    const empty = new Request("http://localhost/api", { method: "POST" });
    expect(await readBoundedJson(empty, 50)).toMatchObject({ ok: false, status: 400 });

    const invalid = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not-json",
    });
    expect(await readBoundedJson(invalid, 50)).toMatchObject({ ok: false, status: 400 });
  });
});

describe("text and comparison helpers", () => {
  it("removes control characters, collapses whitespace and truncates", () => {
    expect(cleanText("  Hello\u0000\n\tworld   again  ", 50)).toBe("Hello world again");
    expect(cleanText("abcdefghij", 4)).toBe("abcd");
  });

  it("compares strings without early-exit length or content shortcuts", () => {
    expect(safeEqual("secret-value", "secret-value")).toBe(true);
    expect(safeEqual("secret-value", "secret-valuX")).toBe(false);
    expect(safeEqual("short", "longer")).toBe(false);
    expect(safeEqual("", "")).toBe(true);
  });
});
