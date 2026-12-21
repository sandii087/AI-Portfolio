import { NextResponse } from "next/server";
import {
  executeTool,
  listToolDefinitions,
  listToolMetadata,
  toolCatalogSummary,
} from "@/lib/tool-registry";
import { providerConfigurationSummary } from "@/lib/providers";
import {
  createRateLimiter,
  getClientIp,
  readBoundedJson,
  safeEqual,
  tooManyRequests,
} from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const publicLimiter = createRateLimiter({
  windowMs: 60_000,
  max: process.env.NODE_ENV === "production" ? 60 : 600,
});
const keyedLimiter = createRateLimiter({
  windowMs: 60_000,
  max: process.env.NODE_ENV === "production" ? 240 : 1200,
});

function hasValidToolKey(request: Request): boolean {
  const expected = process.env.PORTFOLIO_TOOL_API_KEY?.trim();
  const supplied = request.headers.get("x-portfolio-tool-key")?.trim();
  if (!expected || !supplied) return false;
  return safeEqual(expected, supplied);
}

export async function GET() {
  const tools = listToolDefinitions();
  const providers = providerConfigurationSummary();
  return NextResponse.json(
    {
      registered: tools.length,
      allowlistOnly: true,
      categories: toolCatalogSummary(),
      tools: listToolMetadata(),
      providers: {
        rivalConfigured: providers.rival.configured,
        rivalReason: providers.rival.reason,
        geminiConfigured: providers.gemini.configured,
        order: providers.order,
      },
      liveVerification: {
        rival: false,
        note: "Provider configuration is reported honestly. A configured provider is not claimed as live-tested until an approved runtime check succeeds.",
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const keyed = hasValidToolKey(request);
  const limit = keyed
    ? keyedLimiter.check(`tools-key:${ip}`)
    : publicLimiter.check(`tools:${ip}`);
  if (!limit.allowed) return tooManyRequests(limit);

  const body = await readBoundedJson<unknown>(request, MAX_BODY_BYTES);
  if (!body.ok) {
    return NextResponse.json(
      { ok: false, error: body.error },
      { status: body.status, headers: { "Cache-Control": "no-store" } }
    );
  }
  const payload = body.data as { tool?: unknown; input?: unknown };
  if (!payload || typeof payload !== "object" || Array.isArray(payload) || typeof payload.tool !== "string") {
    return NextResponse.json(
      { ok: false, error: "Request body must be {\"tool\": string, \"input\": object}." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const result = await executeTool(payload.tool.slice(0, 80), payload.input ?? {}, {
    signal: request.signal,
  });
  const status = result.ok
    ? 200
    : result.error.code === "invalid_input"
      ? 400
      : result.error.code === "not_found"
        ? 404
        : result.error.code === "timeout"
          ? 504
          : 500;

  return NextResponse.json(
    { ...result, registeredTools: listToolDefinitions().length },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}
