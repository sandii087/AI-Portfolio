import { NextResponse } from "next/server";
import { answerQuestion } from "@/content/faq";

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
  try {
    const body = (await request.json()) as { question?: unknown };
    if (typeof body.question === "string") question = body.question.trim();
  } catch {
    return NextResponse.json({ answer: "Invalid request." }, { status: 400 });
  }

  if (!question || question.length > 280) {
    return NextResponse.json(
      { answer: "Please ask a question between 1 and 280 characters." },
      { status: 400 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { answer: "Rate limit reached. Please try again in a minute or email keeponn87@gmail.com." },
      { status: 429 }
    );
  }

  // Static FAQ mode: no model, no key, no personal or unpublished data.
  return NextResponse.json({ answer: answerQuestion(question) });
}
