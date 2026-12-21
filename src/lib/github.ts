/**
 * Public GitHub metadata for Sandeep's account only.
 * The URL is fixed (no user-controlled outbound requests). Responses are cached
 * in memory, bounded in size, and degrade to stale cache or an explicit
 * "unavailable" result when GitHub rate-limits or errors.
 */

export type PublicRepo = {
  name: string;
  url: string;
  description: string;
  language: string | null;
  stars: number;
  forks: number;
  archived: boolean;
  updatedAt: string;
  note: string | null;
};

export type GitHubActivityResult = {
  available: boolean;
  username: "sandii087";
  profileUrl: string;
  source: "live" | "cache" | "stale-cache" | "unavailable";
  stale: boolean;
  rateLimited: boolean;
  fetchedAt: string | null;
  reason: string | null;
  repos: PublicRepo[];
};

type CacheEntry = { result: GitHubActivityResult; fetchedAt: number; expiresAt: number };

const USERNAME = "sandii087" as const;
const API_URL = "https://api.github.com/users/sandii087/repos?per_page=100&sort=updated&type=owner";
const PROFILE_URL = "https://github.com/sandii087";
const DEFAULT_TTL_MS = 10 * 60 * 1000;
const MAX_REPOS = 9;
const FETCH_TIMEOUT_MS = 8_000;

const CURATED: Record<string, { order: number; note: string | null; description?: string }> = {
  "PhysioMotion-AI": {
    order: 0,
    note: "Public source for the PhysioMotion AI 3D anatomy learning prototype. Some movement content is draft and not clinically reviewed.",
  },
  "AI-Portfolio": {
    order: 1,
    note: "Source for this interactive portfolio, including the Agent Evaluation Lab and assistant routes.",
  },
  "devhub-ai": {
    order: 2,
    note: "The DevHub application lives in the devhub/ subfolder; the repository root also contains an unrelated analytics project.",
    description: "DevHub AI — role-scoped developer collaboration workspace (devhub/ subfolder).",
  },
  "AI-Resume": {
    order: 3,
    note: "Resume and portfolio source material. The official PDF is linked from this portfolio.",
  },
  sandii087: {
    order: 4,
    note: "GitHub profile README repository.",
  },
};

let cache: CacheEntry | null = null;

export function resetGitHubCache() {
  cache = null;
}

function asString(value: unknown, max: number): string {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max)
    : "";
}

function toRepo(raw: unknown): PublicRepo | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const name = asString(record.name, 80);
  const url = asString(record.html_url, 200);
  if (!name || !/^https:\/\/github\.com\/sandii087\/[A-Za-z0-9_.-]+$/.test(url)) return null;
  const curated = CURATED[name];
  const description =
    curated?.description ??
    (asString(record.description, 180) || "No public description provided.");
  return {
    name,
    url,
    description,
    language: record.language ? asString(record.language, 40) || null : null,
    stars: typeof record.stargazers_count === "number" && record.stargazers_count >= 0 ? Math.floor(record.stargazers_count) : 0,
    forks: typeof record.forks_count === "number" && record.forks_count >= 0 ? Math.floor(record.forks_count) : 0,
    archived: record.archived === true,
    updatedAt: asString(record.updated_at, 40),
    note: curated?.note ?? null,
  };
}

function sortRepos(repos: PublicRepo[]): PublicRepo[] {
  return [...repos].sort((a, b) => {
    const orderA = CURATED[a.name]?.order ?? 99;
    const orderB = CURATED[b.name]?.order ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export async function getPublicGitHubActivity(options: {
  fetchImpl?: typeof fetch;
  now?: number;
  ttlMs?: number;
  token?: string | null;
} = {}): Promise<GitHubActivityResult> {
  const now = options.now ?? Date.now();
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const token = options.token === undefined ? process.env.GITHUB_TOKEN : options.token;

  if (cache && cache.expiresAt > now) {
    return { ...cache.result, source: "cache", stale: false };
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "sandeep-ai-portfolio",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const response = await fetchImpl(API_URL, {
      headers,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });

    if (!response.ok) {
      const rateLimited =
        response.status === 429 ||
        (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0");
      if (cache) {
        return {
          ...cache.result,
          source: "stale-cache",
          stale: true,
          rateLimited,
          reason: rateLimited
            ? "GitHub API rate limit reached; showing cached public metadata."
            : `GitHub API returned ${response.status}; showing cached public metadata.`,
        };
      }
      return {
        available: false,
        username: USERNAME,
        profileUrl: PROFILE_URL,
        source: "unavailable",
        stale: false,
        rateLimited,
        fetchedAt: null,
        reason: rateLimited
          ? "GitHub API rate limit reached. Public repository metadata will return after the limit resets."
          : `GitHub API is temporarily unavailable (status ${response.status}).`,
        repos: [],
      };
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      return {
        available: false,
        username: USERNAME,
        profileUrl: PROFILE_URL,
        source: "unavailable",
        stale: false,
        rateLimited: false,
        fetchedAt: cache?.result.fetchedAt ?? null,
        reason: "GitHub returned an unexpected response shape.",
        repos: cache?.result.repos ?? [],
      };
    }

    const repos = sortRepos(
      payload
        .map(toRepo)
        .filter((repo): repo is PublicRepo => repo !== null)
    ).slice(0, MAX_REPOS);

    const result: GitHubActivityResult = {
      available: true,
      username: USERNAME,
      profileUrl: PROFILE_URL,
      source: "live",
      stale: false,
      rateLimited: false,
      fetchedAt: new Date(now).toISOString(),
      reason: null,
      repos,
    };
    cache = { result, fetchedAt: now, expiresAt: now + ttlMs };
    return result;
  } catch {
    if (cache) {
      return {
        ...cache.result,
        source: "stale-cache",
        stale: true,
        reason: "GitHub could not be reached; showing cached public metadata.",
      };
    }
    return {
      available: false,
      username: USERNAME,
      profileUrl: PROFILE_URL,
      source: "unavailable",
      stale: false,
      rateLimited: false,
      fetchedAt: null,
      reason: "GitHub could not be reached right now.",
      repos: [],
    };
  }
}
