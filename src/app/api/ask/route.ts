import { NextResponse } from "next/server";
import { answerPortfolioQuestion, InvalidAskInputError } from "@/lib/assistant-service";
import {
  cleanText,
  createRateLimiter,
  getClientIp,
  readBoundedJson,
  tooManyRequests,
} from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;
const askLimiter = createRateLimiter({
  windowMs: 60_000,
  max: process.env.NODE_ENV === "production" ? 30 : 300,
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = askLimiter.check(`ask:${ip}`);
  if (!limit.allowed) return tooManyRequests(limit);

  const body = await readBoundedJson<unknown>(request, MAX_BODY_BYTES);
  if (!body.ok) {
    return NextResponse.json(
      { error: body.error },
      { status: body.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const payload = await answerPortfolioQuestion(body.data, { signal: request.signal });
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InvalidAskInputError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      );
    }
    // Safe failure: never expose stack traces, env values or provider payloads.
    return NextResponse.json(
      {
        error: "The assistant is temporarily unavailable. Please try again or use the contact links.",
        hint: cleanText("Deterministic local search remains available.", 80),
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    {
      endpoint: "/api/ask",
      method: "POST",
      maxQuestionLength: 400,
      storage: "none",
      notice: "Verified portfolio answers with optional server-side AI providers and deterministic fallback.",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
