import { describe, expect, it } from "vitest";
import {
  askGemini,
  askRival,
  geminiModels,
  getRivalConfig,
  providerConfigurationSummary,
  RIVAL_HOST,
} from "@/lib/providers";

const VALID_URL =
  "https://cortexone-api.rival.io/api/v1/a2a/agents/sandeep-ai-engineering-portfolio-assistant";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function rivalSuccess(text: string) {
  return jsonResponse({
    jsonrpc: "2.0",
    id: "1",
    result: { artifacts: [{ parts: [{ kind: "text", text }] }] },
  });
}

describe("Rival configuration", () => {
  it("stays unconfigured unless both the allowlisted URL and runtime key exist", () => {
    expect(getRivalConfig({})).toMatchObject({ configured: false, reason: /URL is not configured/i });
    expect(getRivalConfig({ RIVAL_PORTFOLIO_AGENT_URL: VALID_URL })).toMatchObject({
      configured: false,
      reason: /API key is not configured/i,
    });
    expect(getRivalConfig({ RIVAL_PORTFOLIO_AGENT_URL: "   ", RIVAL_PORTFOLIO_API_KEY: "k" })).toMatchObject({
      configured: false,
    });
    expect(getRivalConfig({ RIVAL_PORTFOLIO_AGENT_URL: VALID_URL, RIVAL_PORTFOLIO_API_KEY: "  " })).toMatchObject({
      configured: false,
    });
  });

  it("rejects invalid URLs and hosts or paths outside the allowlist", () => {
    const key = "test-runtime-key";
    expect(
      getRivalConfig({ RIVAL_PORTFOLIO_AGENT_URL: "not a url", RIVAL_PORTFOLIO_API_KEY: key })
    ).toMatchObject({ configured: false, reason: /not valid/i });
    for (const bad of [
      "http://cortexone-api.rival.io/api/v1/a2a/agents/sandeep-ai-engineering-portfolio-assistant",
      "https://evil.example/api/v1/a2a/agents/sandeep-ai-engineering-portfolio-assistant",
      "https://cortexone-api.rival.io.evil.example/api/v1/a2a/agents/sandeep-ai-engineering-portfolio-assistant",
      "https://cortexone-api.rival.io/api/v1/agents/sandeep-ai-engineering-portfolio-assistant",
      "https://cortexone-api.rival.io/api/v1/a2a/agents/",
      "https://cortexone-api.rival.io/api/v1/a2a/agents/Bad_Slug",
    ]) {
      expect(
        getRivalConfig({ RIVAL_PORTFOLIO_AGENT_URL: bad, RIVAL_PORTFOLIO_API_KEY: key }),
        bad
      ).toMatchObject({ configured: false, reason: /approved host and path/i });
    }
  });

  it("accepts the approved host and path, trims trailing slash and prefers the portfolio key", () => {
    const config = getRivalConfig({
      RIVAL_PORTFOLIO_AGENT_URL: `${VALID_URL}/`,
      RIVAL_PORTFOLIO_API_KEY: "primary",
      RIVAL_API_KEY: "fallback",
    });
    expect(config).toEqual({ configured: true, endpoint: VALID_URL, apiKey: "primary" });
    if (config.configured) {
      expect(new URL(config.endpoint).hostname).toBe(RIVAL_HOST);
    }
    const fallback = getRivalConfig({
      RIVAL_PORTFOLIO_AGENT_URL: VALID_URL,
      RIVAL_API_KEY: "fallback",
    });
    expect(fallback).toEqual({ configured: true, endpoint: VALID_URL, apiKey: "fallback" });
  });

  it("summarises provider configuration without exposing keys", () => {
    const empty = providerConfigurationSummary({});
    expect(empty).toEqual({
      rival: { configured: false, reason: expect.stringMatching(/URL is not configured/i) },
      gemini: { configured: false, reason: "Gemini is not configured on the server." },
      order: ["rival", "gemini"],
    });
    const configured = providerConfigurationSummary({
      RIVAL_PORTFOLIO_AGENT_URL: VALID_URL,
      RIVAL_PORTFOLIO_API_KEY: "super-secret-rival-key",
      GEMINI_API_KEY: "super-secret-gemini-key",
      ASSISTANT_PROVIDER_ORDER: "gemini, rival, gemini, bogus",
    });
    expect(configured.rival).toEqual({ configured: true, reason: null });
    expect(configured.gemini).toEqual({ configured: true, reason: null });
    expect(configured.order).toEqual(["gemini", "rival"]);
    expect(JSON.stringify(configured)).not.toContain("super-secret");
    expect(
      providerConfigurationSummary({ ASSISTANT_PROVIDER_ORDER: "unknown,other" }).order
    ).toEqual(["rival", "gemini"]);
  });
});

describe("Rival A2A adapter", () => {
  it("skips the network call when not configured", async () => {
    let called = false;
    const result = await askRival("Hello", {
      env: {},
      fetchImpl: async () => {
        called = true;
        return rivalSuccess("nope");
      },
    });
    expect(called).toBe(false);
    expect(result).toMatchObject({ ok: false, provider: "rival", skipped: true });
  });

  it("sends an allowlisted A2A v0.3 message/send request and extracts artifact text", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const result = await askRival("What projects has Sandeep built?", {
      env: { RIVAL_PORTFOLIO_AGENT_URL: VALID_URL, RIVAL_PORTFOLIO_API_KEY: "runtime-secret" },
      history: [
        { role: "user", text: "hi" },
        { role: "assistant", text: "hello" },
      ],
      fetchImpl: async (input, init) => {
        calls.push({ url: String(input), init });
        return rivalSuccess("  DevHub AI, PhysioMotion AI and Sandy Mac AI Assistant.  ");
      },
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(VALID_URL);
    expect(calls[0].init?.method).toBe("POST");
    const headers = calls[0].init?.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer runtime-secret");
    expect(headers["A2A-Version"]).toBe("0.3");
    expect(headers["content-type"]).toBe("application/json");
    const body = JSON.parse(String(calls[0].init?.body)) as {
      jsonrpc: string;
      method: string;
      params: {
        message: { role: string; parts: { kind: string; text: string }[] };
        configuration: { acceptedOutputModes: string[]; blocking: boolean };
      };
    };
    expect(body.jsonrpc).toBe("2.0");
    expect(body.method).toBe("message/send");
    expect(body.params.message.role).toBe("user");
    expect(body.params.configuration).toEqual({
      acceptedOutputModes: ["text/plain"],
      blocking: true,
    });
    const prompt = body.params.message.parts[0].text;
    expect(prompt).toContain("Visitor question: What projects has Sandeep built?");
    expect(prompt).toContain("Recent conversation:");
    expect(prompt).toContain("VERIFIED PORTFOLIO KNOWLEDGE");
    expect(result).toEqual({
      ok: true,
      provider: "rival",
      answer: "DevHub AI, PhysioMotion AI and Sandy Mac AI Assistant.",
      model: "A2A v0.3",
    });
    expect(JSON.stringify(result)).not.toContain("runtime-secret");
  });

  it("extracts replies from message parts, agent history and status messages", async () => {
    const env = { RIVAL_PORTFOLIO_AGENT_URL: VALID_URL, RIVAL_PORTFOLIO_API_KEY: "k" };
    const fromMessage = await askRival("Q", {
      env,
      fetchImpl: async () =>
        jsonResponse({
          result: { message: { role: "agent", parts: [{ kind: "text", text: "Direct reply" }] } },
        }),
    });
    expect(fromMessage).toMatchObject({ ok: true, answer: "Direct reply" });

    const fromHistory = await askRival("Q", {
      env,
      fetchImpl: async () =>
        jsonResponse({
          result: {
            history: [
              { role: "user", parts: [{ kind: "text", text: "Question" }] },
              { role: "agent", parts: [{ kind: "text", text: "Earlier agent reply" }] },
              { role: "user", parts: [{ kind: "text", text: "Follow-up" }] },
            ],
          },
        }),
    });
    expect(fromHistory).toMatchObject({ ok: true, answer: "Earlier agent reply" });

    const fromStatus = await askRival("Q", {
      env,
      fetchImpl: async () =>
        jsonResponse({
          result: {
            status: { state: "completed", message: { parts: [{ kind: "text", text: "Status reply" }] } },
          },
        }),
    });
    expect(fromStatus).toMatchObject({ ok: true, answer: "Status reply" });
  });

  it("treats failed statuses, empty replies and JSON-RPC errors as failures", async () => {
    const env = { RIVAL_PORTFOLIO_AGENT_URL: VALID_URL, RIVAL_PORTFOLIO_API_KEY: "k" };
    const failedStatus = await askRival("Q", {
      env,
      fetchImpl: async () =>
        jsonResponse({
          result: {
            status: { state: "failed", message: { parts: [{ kind: "text", text: "ignored" }] } },
            message: { parts: [{ kind: "text", text: "ignored too" }] },
          },
        }),
    });
    expect(failedStatus).toMatchObject({ ok: false, provider: "rival", reason: /empty response/i });

    const rpcError = await askRival("Q", {
      env,
      fetchImpl: async () => jsonResponse({ error: { code: -32000, message: "internal detail" } }),
    });
    expect(rpcError).toMatchObject({ ok: false, provider: "rival", reason: /JSON-RPC error/i });
    expect(JSON.stringify(rpcError)).not.toContain("internal detail");

    const unreadable = await askRival("Q", {
      env,
      fetchImpl: async () => new Response("not json", { status: 200 }),
    });
    expect(unreadable).toMatchObject({ ok: false, reason: /unreadable response/i });
  });

  it("maps HTTP failures to honest, non-leaking reasons", async () => {
    const env = { RIVAL_PORTFOLIO_AGENT_URL: VALID_URL, RIVAL_PORTFOLIO_API_KEY: "secret" };
    const cases: [number, RegExp][] = [
      [401, /rejected the server credential/i],
      [403, /rejected the server credential/i],
      [429, /rate limited/i],
      [503, /HTTP 503/i],
    ];
    for (const [status, pattern] of cases) {
      const result = await askRival("Q", {
        env,
        fetchImpl: async () => new Response("provider body with possible detail", { status }),
      });
      expect(result).toMatchObject({ ok: false, provider: "rival", status });
      if (!result.ok) {
        expect(result.reason).toMatch(pattern);
        expect(result.reason).not.toContain("secret");
      }
    }
  });

  it("handles network errors, timeouts and cancellation safely", async () => {
    const env = { RIVAL_PORTFOLIO_AGENT_URL: VALID_URL, RIVAL_PORTFOLIO_API_KEY: "k" };
    const offline = await askRival("Q", {
      env,
      fetchImpl: async () => {
        throw new Error("ECONNREFUSED at secret-host");
      },
    });
    expect(offline).toMatchObject({ ok: false, reason: /could not be reached/i });
    expect(JSON.stringify(offline)).not.toContain("secret-host");

    const slow = await askRival("Q", {
      env,
      timeoutMs: 10,
      fetchImpl: async (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError"))
          );
        }),
    });
    expect(slow).toMatchObject({ ok: false, reason: /did not respond within the timeout/i });

    const controller = new AbortController();
    controller.abort();
    let called = false;
    const cancelled = await askRival("Q", {
      env,
      signal: controller.signal,
      fetchImpl: async () => {
        called = true;
        return rivalSuccess("late");
      },
    });
    expect(called).toBe(false);
    expect(cancelled).toMatchObject({ ok: false, reason: "Request cancelled." });
  });

  it("keeps only the last four history items in the prompt", async () => {
    let prompt = "";
    await askRival("Latest?", {
      env: { RIVAL_PORTFOLIO_AGENT_URL: VALID_URL, RIVAL_PORTFOLIO_API_KEY: "k" },
      history: [
        { role: "user", text: "one" },
        { role: "user", text: "two" },
        { role: "user", text: "three" },
        { role: "user", text: "four" },
        { role: "user", text: "five" },
        { role: "assistant", text: "six" },
      ],
      fetchImpl: async (_input, init) => {
        const body = JSON.parse(String(init?.body)) as {
          params: { message: { parts: { text: string }[] } };
        };
        prompt = body.params.message.parts[0].text;
        return rivalSuccess("ok");
      },
    });
    expect(prompt).not.toContain("Visitor: one");
    expect(prompt).not.toContain("Visitor: two");
    expect(prompt).toContain("Visitor: three");
    expect(prompt).toContain("Assistant: six");
  });
});

describe("Gemini optional adapter", () => {
  it("deduplicates the model chain with GEMINI_MODEL first", () => {
    expect(geminiModels({})).toEqual([
      "gemini-2.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-2.5-flash",
      "gemini-flash-latest",
    ]);
    expect(geminiModels({ GEMINI_MODEL: "gemini-2.5-flash" })).toEqual([
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-flash-latest",
    ]);
  });

  it("skips without a network call when GEMINI_API_KEY is missing", async () => {
    let called = false;
    const result = await askGemini("Hello", {
      env: {},
      fetchImpl: async () => {
        called = true;
        return jsonResponse({});
      },
    });
    expect(called).toBe(false);
    expect(result).toMatchObject({ ok: false, provider: "gemini", skipped: true });
  });

  it("calls the allowlisted Google endpoint with bounded output and returns text", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const result = await askGemini("What is Sandy?", {
      env: { GEMINI_API_KEY: "gemini-secret" },
      history: [{ role: "assistant", text: "Earlier reply" }],
      fetchImpl: async (input, init) => {
        calls.push({ url: String(input), init });
        return jsonResponse({
          candidates: [{ content: { parts: [{ text: "Sandy is an allowlisted Electron prototype." }] } }],
        });
      },
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent"
    );
    const headers = calls[0].init?.headers as Record<string, string>;
    expect(headers["x-goog-api-key"]).toBe("gemini-secret");
    const body = JSON.parse(String(calls[0].init?.body)) as {
      system_instruction: { parts: { text: string }[] };
      contents: { role: string; parts: { text: string }[] }[];
      generationConfig: { maxOutputTokens: number; temperature: number };
    };
    expect(body.system_instruction.parts[0].text).toContain("VERIFIED PORTFOLIO KNOWLEDGE");
    expect(body.contents[0]).toEqual({ role: "model", parts: [{ text: "Earlier reply" }] });
    expect(body.contents.at(-1)).toEqual({ role: "user", parts: [{ text: "What is Sandy?" }] });
    expect(body.generationConfig.maxOutputTokens).toBe(420);
    expect(result).toEqual({
      ok: true,
      provider: "gemini",
      answer: "Sandy is an allowlisted Electron prototype.",
      model: "gemini-2.5-flash-lite",
    });
    expect(JSON.stringify(result)).not.toContain("gemini-secret");
  });

  it("retries the free-tier model chain on 404, 429 and network failures", async () => {
    const urls: string[] = [];
    let attempt = 0;
    const result = await askGemini("Q", {
      env: { GEMINI_API_KEY: "k", GEMINI_MODEL: "custom-first" },
      fetchImpl: async (input) => {
        urls.push(String(input));
        attempt += 1;
        if (attempt === 1) return new Response("missing", { status: 404 });
        if (attempt === 2) return new Response("limited", { status: 429 });
        if (attempt === 3) throw new Error("network");
        return jsonResponse({
          candidates: [{ content: { parts: [{ text: "final answer" }] } }],
        });
      },
    });
    expect(result).toMatchObject({ ok: true, answer: "final answer" });
    expect(urls.map((url) => url.split("/models/")[1].split(":")[0])).toEqual([
      "custom-first",
      "gemini-2.5-flash-lite",
      "gemini-flash-lite-latest",
      "gemini-2.5-flash",
    ]);
  });

  it("stops on non-retryable HTTP errors and reports unavailable after the chain", async () => {
    let calls = 0;
    const badRequest = await askGemini("Q", {
      env: { GEMINI_API_KEY: "k" },
      fetchImpl: async () => {
        calls += 1;
        return new Response("bad request", { status: 400 });
      },
    });
    expect(calls).toBe(1);
    expect(badRequest).toMatchObject({ ok: false, provider: "gemini", status: 400 });
    if (!badRequest.ok) expect(badRequest.reason).toMatch(/HTTP 400/);

    let attempts = 0;
    const down = await askGemini("Q", {
      env: { GEMINI_API_KEY: "k" },
      fetchImpl: async () => {
        attempts += 1;
        throw new Error("offline");
      },
    });
    expect(attempts).toBe(4);
    expect(down).toMatchObject({ ok: false, reason: /unavailable after trying the model chain/i });
  });

  it("returns empty candidates as unavailable and honours pre-aborted signals", async () => {
    const empty = await askGemini("Q", {
      env: { GEMINI_API_KEY: "k", GEMINI_MODEL: "only-one", ASSISTANT_PROVIDER_ORDER: "gemini" },
      fetchImpl: async () => jsonResponse({ candidates: [{ content: { parts: [{ text: " " }] } }] }),
    });
    // The adapter still tries the remaining default models; all return empty.
    expect(empty.ok).toBe(false);

    const controller = new AbortController();
    controller.abort();
    let called = false;
    const cancelled = await askGemini("Q", {
      env: { GEMINI_API_KEY: "k" },
      signal: controller.signal,
      fetchImpl: async () => {
        called = true;
        return jsonResponse({});
      },
    });
    expect(called).toBe(false);
    expect(cancelled).toMatchObject({ ok: false, reason: "Request cancelled." });
  });
});
