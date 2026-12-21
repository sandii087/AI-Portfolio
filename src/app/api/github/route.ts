import { NextResponse } from "next/server";
import { getPublicGitHubActivity } from "@/lib/github";
import {
  createRateLimiter,
  getClientIp,
  tooManyRequests,
} from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const limiter = createRateLimiter({
  windowMs: 60_000,
  max: process.env.NODE_ENV === "production" ? 30 : 300,
});

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const limit = limiter.check(`github:${ip}`);
  if (!limit.allowed) return tooManyRequests(limit);

  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get("limit") ?? "6");
  const count = Number.isFinite(rawLimit) ? Math.min(9, Math.max(1, Math.round(rawLimit))) : 6;

  const result = await getPublicGitHubActivity();
  return NextResponse.json(
    {
      ...result,
      repos: result.repos.slice(0, count),
      fixedAccount: "sandii087",
      cache: "in-memory TTL; no user-controlled outbound URL",
    },
    {
      headers: {
        "Cache-Control": result.available
          ? "public, s-maxage=600, stale-while-revalidate=1200"
          : "no-store",
      },
    }
  );
}
