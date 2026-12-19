import { NextResponse } from "next/server";
import { answerQuestion } from "@/lib/assistant";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now > entry.resetAt) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS;
}

export async function POST(request: Request) {
  let question = "";
  let previousTopicId: string | null = null;
  try {
    const body = (await request.json()) as {
      question?: unknown;
      previousTopicId?: unknown;
    };
    if (typeof body.question === "string") question = body.question.trim();
    if (typeof body.previousTopicId === "string") previousTopicId = body.previousTopicId;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!question || question.length > 280) {
    return NextResponse.json(
      { error: "Please ask a question between 1 and 280 characters." },
      { status: 400 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  if (rateLimited(ip)) {
    return NextResponse.json(
      {
        error:
          "Rate limit reached. Please try again shortly or email keeponn87@gmail.com.",
      },
      { status: 429 }
    );
  }

  // No portfolio-specific AI provider is configured. Answers come only from
  // vetted public portfolio data; no conversation text is stored.
  return NextResponse.json(answerQuestion(question, previousTopicId));
}
