import { beforeEach, describe, expect, it } from "vitest";
import { getPublicGitHubActivity, resetGitHubCache } from "@/lib/github";

const API_URL = "https://api.github.com/users/sandii087/repos?per_page=100&sort=updated&type=owner";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

const RAW_REPOS = [
  {
    name: "devhub-ai",
    html_url: "https://github.com/sandii087/devhub-ai",
    description: "Root description ignored for curated repo",
    language: "Python",
    stargazers_count: 4,
    forks_count: 1,
    archived: false,
    updated_at: "2026-12-10T10:00:00Z",
  },
  {
    name: "PhysioMotion-AI",
    html_url: "https://github.com/sandii087/PhysioMotion-AI",
    description: "Unverified raw description",
    language: "TypeScript",
    stargazers_count: 12,
    forks_count: 2,
    archived: false,
    updated_at: "2026-12-01T10:00:00Z",
  },
  {
    name: "other-person-repo",
    html_url: "https://github.com/someone-else/other-person-repo",
    description: "Should be filtered by URL allowlist",
    language: "Go",
    stargazers_count: 999,
    forks_count: 99,
    archived: false,
    updated_at: "2026-12-15T10:00:00Z",
  },
  {
    name: "experiment",
    html_url: "https://github.com/sandii087/experiment",
    description: "A public experiment",
    language: null,
    stargazers_count: 0,
    forks_count: 0,
    archived: true,
    updated_at: "2026-11-01T10:00:00Z",
  },
];

describe("public GitHub activity metadata", () => {
  beforeEach(() => resetGitHubCache());

  it("fetches only the fixed public GitHub API URL and filters foreign repo URLs", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), init });
      return jsonResponse(RAW_REPOS);
    };
    const result = await getPublicGitHubActivity({ fetchImpl, now: 1_000_000, token: null });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(API_URL);
    const headers = calls[0].init?.headers as Record<string, string>;
    expect(headers["User-Agent"]).toBe("sandeep-ai-portfolio");
    expect(headers.Authorization).toBeUndefined();
    expect(result.available).toBe(true);
    expect(result.source).toBe("live");
    expect(result.username).toBe("sandii087");
    expect(result.profileUrl).toBe("https://github.com/sandii087");
    expect(result.repos.map((repo) => repo.name)).toEqual([
      "PhysioMotion-AI",
      "devhub-ai",
      "experiment",
    ]);
    expect(result.repos.some((repo) => repo.name === "other-person-repo")).toBe(false);
    expect(result.repos[0].note).toMatch(/draft and not clinically reviewed/i);
    expect(result.repos[1].description).toMatch(/devhub\/ subfolder/i);
    expect(result.repos[2].archived).toBe(true);
    expect(result.repos[2].language).toBeNull();
    expect(result.fetchedAt).toBe(new Date(1_000_000).toISOString());
  });

  it("sends a server token only when provided and never returns it", async () => {
    let authHeader: string | null = null;
    const result = await getPublicGitHubActivity({
      now: 2_000_000,
      token: "test-token-not-real",
      fetchImpl: async (_input, init) => {
        authHeader = (init?.headers as Record<string, string>).Authorization ?? null;
        return jsonResponse([]);
      },
    });
    expect(authHeader).toBe("Bearer test-token-not-real");
    expect(JSON.stringify(result)).not.toContain("test-token-not-real");
  });

  it("caches successful responses in memory for the TTL and refetches after expiry", async () => {
    let calls = 0;
    const fetchImpl: typeof fetch = async () => {
      calls += 1;
      return jsonResponse(RAW_REPOS);
    };
    const first = await getPublicGitHubActivity({ fetchImpl, now: 10_000, ttlMs: 60_000 });
    expect(first.source).toBe("live");
    const cached = await getPublicGitHubActivity({ fetchImpl, now: 20_000, ttlMs: 60_000 });
    expect(cached.source).toBe("cache");
    expect(cached.stale).toBe(false);
    expect(cached.available).toBe(true);
    expect(calls).toBe(1);

    const refreshed = await getPublicGitHubActivity({ fetchImpl, now: 71_000, ttlMs: 60_000 });
    expect(refreshed.source).toBe("live");
    expect(calls).toBe(2);
  });

  it("returns an honest unavailable result when rate-limited with no cache", async () => {
    const result = await getPublicGitHubActivity({
      now: 100,
      fetchImpl: async () =>
        jsonResponse({ message: "API rate limit exceeded" }, 403, {
          "x-ratelimit-remaining": "0",
        }),
    });
    expect(result.available).toBe(false);
    expect(result.rateLimited).toBe(true);
    expect(result.source).toBe("unavailable");
    expect(result.repos).toEqual([]);
    expect(result.reason).toMatch(/rate limit/i);
  });

  it("falls back to stale cache when GitHub fails or rate-limits", async () => {
    const now = 50_000;
    await getPublicGitHubActivity({
      now,
      ttlMs: 1_000,
      fetchImpl: async () => jsonResponse(RAW_REPOS),
    });
    const rateLimited = await getPublicGitHubActivity({
      now: now + 2_000,
      ttlMs: 1_000,
      fetchImpl: async () => new Response("slow down", { status: 429 }),
    });
    expect(rateLimited.available).toBe(true);
    expect(rateLimited.source).toBe("stale-cache");
    expect(rateLimited.stale).toBe(true);
    expect(rateLimited.rateLimited).toBe(true);
    expect(rateLimited.reason).toMatch(/cached public metadata/i);
    expect(rateLimited.repos.length).toBeGreaterThan(0);
  });

  it("falls back to stale cache on network errors", async () => {
    const now = 80_000;
    await getPublicGitHubActivity({
      now,
      ttlMs: 1_000,
      fetchImpl: async () => jsonResponse(RAW_REPOS),
    });
    const result = await getPublicGitHubActivity({
      now: now + 2_000,
      ttlMs: 1_000,
      fetchImpl: async () => {
        throw new Error("network offline");
      },
    });
    expect(result.source).toBe("stale-cache");
    expect(result.available).toBe(true);
    expect(result.reason).toMatch(/could not be reached/i);
  });

  it("returns unavailable on network errors, server errors and malformed payloads without a cache", async () => {
    const offline = await getPublicGitHubActivity({
      fetchImpl: async () => {
        throw new Error("offline");
      },
    });
    expect(offline.available).toBe(false);
    expect(offline.reason).toMatch(/could not be reached/i);

    resetGitHubCache();
    const serverError = await getPublicGitHubActivity({
      fetchImpl: async () => new Response("oops", { status: 503 }),
    });
    expect(serverError.available).toBe(false);
    expect(serverError.rateLimited).toBe(false);
    expect(serverError.reason).toMatch(/status 503/i);

    resetGitHubCache();
    const malformed = await getPublicGitHubActivity({
      fetchImpl: async () => jsonResponse({ not: "an array" }),
    });
    expect(malformed.available).toBe(false);
    expect(malformed.reason).toMatch(/unexpected response shape/i);
  });

  it("bounds the number of repositories to nine", async () => {
    const many = Array.from({ length: 15 }, (_, index) => ({
      name: `repo-${index}`,
      html_url: `https://github.com/sandii087/repo-${index}`,
      description: `Repo ${index}`,
      language: "TypeScript",
      stargazers_count: index,
      forks_count: 0,
      archived: false,
      updated_at: `2026-11-${String((index % 28) + 1).padStart(2, "0")}T10:00:00Z`,
    }));
    const result = await getPublicGitHubActivity({
      fetchImpl: async () => jsonResponse(many),
    });
    expect(result.repos).toHaveLength(9);
  });
});
