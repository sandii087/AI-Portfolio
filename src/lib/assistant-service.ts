import {
  answerQuestion,
  isPromptInjection,
  isRecruiterIntent,
  type AssistantResult,
} from "@/lib/assistant";
import { derivePortfolioActions, type PortfolioAction } from "@/lib/actions";
import {
  askGemini,
  askRival,
  providerConfigurationSummary,
  type ProviderEnv,
  type ProviderHistoryItem,
  type ProviderResult,
} from "@/lib/providers";
import { executeTool, listToolDefinitions } from "@/lib/tool-registry";

export type ActivityStatus = "ok" | "failed" | "skipped" | "fallback" | "blocked";

export type ActivityEvent = {
  step: string;
  status: ActivityStatus;
  detail: string;
  durationMs?: number;
};

export type AssistantMode = "rival" | "gemini" | "portfolio-search";

export type AskResponse = {
  answer: string;
  source: string;
  sourceLabel: string;
  topicId: string | null;
  mode: AssistantMode;
  model?: string;
  provider: { id: "rival" | "gemini" | "local-search"; label: string; live: boolean };
  actions: PortfolioAction[];
  activity: ActivityEvent[];
  tools: {
    registered: number;
    called: string[];
    executions: { tool: string; ok: boolean; durationMs: number }[];
  };
  notice: string;
  injectionBlocked?: boolean;
};

export type AskInput = {
  question: string;
  previousTopicId?: string | null;
  history?: ProviderHistoryItem[];
};

export type AskDependencies = {
  env?: ProviderEnv;
  fetchImpl?: typeof fetch;
  rival?: (question: string, options: {
    history?: ProviderHistoryItem[];
    env?: ProviderEnv;
    fetchImpl?: typeof fetch;
    signal?: AbortSignal;
  }) => Promise<ProviderResult>;
  gemini?: (question: string, options: {
    history?: ProviderHistoryItem[];
    env?: ProviderEnv;
    fetchImpl?: typeof fetch;
    signal?: AbortSignal;
  }) => Promise<ProviderResult>;
  answerLocal?: typeof answerQuestion;
  signal?: AbortSignal;
};

const MAX_QUESTION = 400;
const MAX_HISTORY_ITEMS = 6;
const MAX_HISTORY_CHARS = 300;
const NOTICE =
  "Answers use verified public portfolio data with an optional server-side AI provider. Conversation content is not stored.";

export class InvalidAskInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidAskInputError";
  }
}

export function sanitizeAskInput(raw: unknown): AskInput {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new InvalidAskInputError("Request body must be an object.");
  }
  const body = raw as Record<string, unknown>;
  const question = typeof body.question === "string" ? body.question.replace(/\s+/g, " ").trim() : "";
  if (question.length < 1 || question.length > MAX_QUESTION) {
    throw new InvalidAskInputError(`Question must be between 1 and ${MAX_QUESTION} characters.`);
  }
  let previousTopicId: string | null = null;
  if (typeof body.previousTopicId === "string" && body.previousTopicId.length <= 40) {
    previousTopicId = body.previousTopicId;
  }
  let history: ProviderHistoryItem[] = [];
  if (Array.isArray(body.history)) {
    history = body.history
      .filter(
        (item): item is { role: "user" | "assistant"; text: string } =>
          Boolean(item) &&
          typeof item === "object" &&
          !Array.isArray(item) &&
          ((item as { role?: unknown }).role === "user" ||
            (item as { role?: unknown }).role === "assistant") &&
          typeof (item as { text?: unknown }).text === "string"
      )
      .slice(-MAX_HISTORY_ITEMS)
      .map((item) => ({ role: item.role, text: item.text.replace(/\s+/g, " ").trim().slice(0, MAX_HISTORY_CHARS) }))
      .filter((item) => item.text.length > 0 && !isPromptInjection(item.text));
  }
  return { question, previousTopicId, history };
}

function labelFor(provider: ProviderResult | { provider: "local-search" }):
  AskResponse["provider"] {
  if (provider.provider === "local-search") {
    return { id: "local-search", label: "local search", live: false };
  }
  if ("ok" in provider && provider.ok) {
    if (provider.provider === "rival") {
      return { id: "rival", label: `rival · ${provider.model}`, live: true };
    }
    return { id: "gemini", label: `gemini · ${provider.model}`, live: true };
  }
  return { id: "local-search", label: "local search", live: false };
}

function localPayload(
  local: AssistantResult,
  actions: PortfolioAction[],
  activity: ActivityEvent[],
  executions: { tool: string; ok: boolean; durationMs: number }[],
  injectionBlocked = false
): AskResponse {
  return {
    answer: local.answer,
    source: local.source,
    sourceLabel: local.sourceLabel,
    topicId: local.topicId,
    mode: "portfolio-search",
    provider: labelFor({ provider: "local-search" }),
    actions,
    activity,
    tools: {
      registered: listToolDefinitions().length,
      called: executions.map((item) => item.tool),
      executions,
    },
    notice: NOTICE,
    ...(injectionBlocked ? { injectionBlocked: true } : {}),
  };
}

/**
 * Orchestrates one bounded assistant request:
 * 1. deterministic safety screening (prompt injection / recruiter scoring)
 * 2. optional allowlisted provider chain (Rival A2A → Gemini), server-side only
 * 3. honest deterministic local fallback with real tool-registry execution
 * 4. allowlisted controller actions parsed only from the user's explicit request
 */
export async function answerPortfolioQuestion(
  rawInput: unknown,
  deps: AskDependencies = {}
): Promise<AskResponse> {
  const startedAt = Date.now();
  const input = sanitizeAskInput(rawInput);
  const env = deps.env ?? process.env;
  const localAnswer = deps.answerLocal ?? answerQuestion;
  const askRivalImpl = deps.rival ?? askRival;
  const askGeminiImpl = deps.gemini ?? askGemini;
  const activity: ActivityEvent[] = [
    {
      step: "input-validation",
      status: "ok",
      detail: `Question and ${input.history?.length ?? 0} history item(s) accepted within bounds.`,
      durationMs: Date.now() - startedAt,
    },
  ];
  const askedActions = derivePortfolioActions(input.question);

  // Screen prompt injection before any provider is called.
  if (isPromptInjection(input.question)) {
    const local = localAnswer(input.question, input.previousTopicId ?? null);
    activity.push({
      step: "prompt-injection-screen",
      status: "blocked",
      detail: "Override or hidden-prompt extraction pattern detected; provider calls skipped.",
    });
    activity.push({
      step: "local-search",
      status: "ok",
      detail: "Returned deterministic refusal without running external providers.",
    });
    return localPayload(local, [], activity, [], true);
  }

  const actions = askedActions;
  // Recruiter/ATS questions are handled deterministically so no provider can invent scores.
  if (isRecruiterIntent(input.question)) {
    const local = localAnswer(input.question, input.previousTopicId ?? null);
    activity.push({
      step: "deterministic-route",
      status: "ok",
      detail: "Recruiter/ATS question routed to deterministic evidence guidance; provider calls skipped.",
    });
    return localPayload(local, actions, activity, []);
  }

  const summary = providerConfigurationSummary(env);
  const attempts: Record<string, string> = {};
  let providerResult: Extract<ProviderResult, { ok: true }> | null = null;

  for (const providerId of summary.order) {
    if (deps.signal?.aborted) {
      activity.push({
        step: `${providerId}-call`,
        status: "skipped",
        detail: "Request cancelled by the client before this provider was called.",
      });
      break;
    }
    const providerStartedAt = Date.now();
    const step = providerId === "rival" ? "rival-a2a" : "gemini-api";
    let result: ProviderResult;
    try {
      result =
        providerId === "rival"
          ? await askRivalImpl(input.question, {
              history: input.history,
              env,
              fetchImpl: deps.fetchImpl,
              signal: deps.signal,
            })
          : await askGeminiImpl(input.question, {
              history: input.history,
              env,
              fetchImpl: deps.fetchImpl,
              signal: deps.signal,
            });
    } catch {
      result = { ok: false, provider: providerId, reason: `${providerId} adapter failed safely.` };
    }
    const durationMs = Date.now() - providerStartedAt;
    if (result.ok) {
      attempts[providerId] = "ok";
      activity.push({
        step,
        status: "ok",
        detail: `${providerId === "rival" ? "Rival A2A" : "Gemini"} returned a response (${result.model}).`,
        durationMs,
      });
      providerResult = result;
      break;
    }
    attempts[providerId] = result.skipped ? "not-configured" : "failed";
    activity.push({
      step,
      status: result.skipped ? "skipped" : "failed",
      detail: result.reason,
      durationMs,
    });
  }

  if (providerResult) {
    const local = localAnswer(input.question, input.previousTopicId ?? null);
    if (actions.length) {
      activity.push({
        step: "controller-actions",
        status: "ok",
        detail: `${actions.length} allowlisted action(s) returned for browser-side validation; execution is confirmed by the UI.`,
      });
    }
    activity.push({
      step: "tool-registry",
      status: "ok",
      detail: `${listToolDefinitions().length} typed tools registered; none invoked for this provider answer.`,
    });
    return {
      answer: providerResult.answer,
      source: local.source,
      sourceLabel: local.sourceLabel,
      topicId: local.topicId,
      mode: providerResult.provider,
      model: providerResult.model,
      provider: labelFor(providerResult),
      actions,
      activity,
      tools: { registered: listToolDefinitions().length, called: [], executions: [] },
      notice: NOTICE,
    };
  }

  // Deterministic local fallback: actually execute the allowlisted search tool.
  const toolStartedAt = Date.now();
  const search = await executeTool(
    "search_portfolio",
    { query: input.question.slice(0, 160), limit: 5 },
    { signal: deps.signal }
  );
  const executions = [
    { tool: "search_portfolio", ok: search.ok, durationMs: search.durationMs },
  ];
  const matchCount =
    search.ok && typeof search.data === "object" && search.data && "count" in search.data
      ? Number((search.data as { count: unknown }).count)
      : 0;
  activity.push({
    step: "search_portfolio",
    status: search.ok ? "ok" : "failed",
    detail: search.ok
      ? `Deterministic portfolio search returned ${matchCount} match(es).`
      : `Deterministic search failed safely: ${search.error.message}`,
    durationMs: Date.now() - toolStartedAt,
  });

  const local = localAnswer(input.question, input.previousTopicId ?? null);
  const matched = local.source !== "#contact" || local.topicId !== null;
  activity.push({
    step: "local-search",
    status: "ok",
    detail: !matched
      ? "No verified topic matched; returned the honest fallback answer."
      : local.topicId
        ? `Matched verified topic "${local.topicId}".`
        : `Matched verified source "${local.sourceLabel}".`,
  });
  if (actions.length) {
    activity.push({
      step: "controller-actions",
      status: "ok",
      detail: `${actions.length} allowlisted action(s) returned for browser-side validation.`,
    });
  }
  const fallbackDetail = Object.entries(attempts)
    .map(([id, status]) => `${id}: ${status}`)
    .join("; ");
  activity.push({
    step: "provider-chain",
    status: "fallback",
    detail: fallbackDetail
      ? `Provider chain fell back to deterministic local search (${fallbackDetail}).`
      : "No external AI provider is configured; answered by deterministic local search.",
  });

  return localPayload(local, actions, activity, executions);
}
