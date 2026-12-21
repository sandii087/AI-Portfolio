import { NextResponse } from "next/server";
import {
  ROLE_PRESETS,
  evidenceToMarkdown,
  matchJobDescription,
  presetById,
} from "@/lib/recruiter";
import {
  cleanText,
  createRateLimiter,
  getClientIp,
  readBoundedJson,
  tooManyRequests,
} from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const MAX_JD_CHARS = 6000;
const limiter = createRateLimiter({
  windowMs: 60_000,
  max: process.env.NODE_ENV === "production" ? 20 : 300,
});

export async function GET() {
  return NextResponse.json(
    {
      method: "POST",
      presets: ROLE_PRESETS,
      disclosure:
        "Transparent evidence mapping only. No ATS score, percentage match, ranking or hiring prediction is calculated. Submitted text is processed in memory and not stored.",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = limiter.check(`recruiter:${ip}`);
  if (!limit.allowed) return tooManyRequests(limit);

  const body = await readBoundedJson<unknown>(request, MAX_BODY_BYTES);
  if (!body.ok) {
    return NextResponse.json(
      { error: body.error },
      { status: body.status, headers: { "Cache-Control": "no-store" } }
    );
  }
  const raw = body.data as { jobDescription?: unknown; presetId?: unknown };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json(
      { error: "Request body must be an object." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  const jobDescription =
    typeof raw.jobDescription === "string"
      ? cleanText(raw.jobDescription, MAX_JD_CHARS)
      : "";
  if (typeof raw.jobDescription === "string" && raw.jobDescription.length > MAX_JD_CHARS) {
    return NextResponse.json(
      { error: `Job description must be at most ${MAX_JD_CHARS} characters.` },
      { status: 413, headers: { "Cache-Control": "no-store" } }
    );
  }
  const presetId = typeof raw.presetId === "string" && raw.presetId.trim() ? raw.presetId.trim() : undefined;
  if (presetId && !presetById(presetId)) {
    return NextResponse.json(
      { error: "Unknown role preset id." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (!presetId && jobDescription.length < 20) {
    return NextResponse.json(
      { error: "Paste a job description of at least 20 characters or choose a role preset." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = matchJobDescription(jobDescription, presetId);
  return NextResponse.json(
    {
      result,
      markdown: evidenceToMarkdown(result),
      processedInMemory: true,
      stored: false,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
