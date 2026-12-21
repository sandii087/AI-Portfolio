/**
 * Small, dependency-free server-side security helpers.
 * In-memory limits are per server instance (not a distributed store) and are
 * intentionally conservative: they protect free-tier quotas and bound work.
 */

export type RateLimitOptions = {
  windowMs: number;
  max: number;
  maxKeys?: number;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
};

type Bucket = { count: number; resetAt: number };

export type RateLimiter = {
  check: (key: string, now?: number) => RateLimitResult;
  reset: () => void;
  size: () => number;
};

export function createRateLimiter(options: RateLimitOptions): RateLimiter {
  const { windowMs, max } = options;
  const maxKeys = options.maxKeys ?? 5_000;
  const buckets = new Map<string, Bucket>();

  function prune(now: number) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
    // Drop oldest insertion keys if the map is still oversized.
    while (buckets.size >= maxKeys) {
      const first = buckets.keys().next().value as string | undefined;
      if (!first) break;
      buckets.delete(first);
    }
  }

  return {
    check(key: string, now: number = Date.now()): RateLimitResult {
      const safeKey = key.slice(0, 200) || "unknown";
      let bucket = buckets.get(safeKey);
      if (!bucket || bucket.resetAt <= now) {
        if (buckets.size >= maxKeys) prune(now);
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(safeKey, bucket);
      }
      bucket.count += 1;
      const allowed = bucket.count <= max;
      return {
        allowed,
        limit: max,
        remaining: Math.max(0, max - bucket.count),
        retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
        resetAt: bucket.resetAt,
      };
    },
    reset() {
      buckets.clear();
    },
    size() {
      return buckets.size;
    },
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "local";
}

export function tooManyRequests(result: RateLimitResult): Response {
  return Response.json(
    {
      error: "Rate limit reached. Please try again shortly or email keeponn87@gmail.com.",
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "Cache-Control": "no-store",
      },
    }
  );
}

export type JsonReadResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 400 | 413 | 415; error: string };

/**
 * Reads and bounds a JSON request body. Enforces both declared and actual size
 * so a client cannot stream unexpectedly large payloads into memory.
 */
export async function readBoundedJson<T = unknown>(
  request: Request,
  maxBytes: number
): Promise<JsonReadResult<T>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType && !contentType.toLowerCase().includes("application/json")) {
    return { ok: false, status: 415, error: "Content-Type must be application/json." };
  }

  const declared = Number(request.headers.get("content-length") ?? "NaN");
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, status: 413, error: "Request body is too large." };
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, status: 400, error: "Could not read request body." };
  }

  const bytes = new TextEncoder().encode(text).byteLength;
  if (bytes > maxBytes) {
    return { ok: false, status: 413, error: "Request body is too large." };
  }
  if (!text.trim()) {
    return { ok: false, status: 400, error: "Request body is required." };
  }

  try {
    return { ok: true, data: JSON.parse(text) as T };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON body." };
  }
}

/** Removes control characters and collapses whitespace for bounded text fields. */
export function cleanText(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/** Constant-time string comparison for server-to-server bearer tokens. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}
