"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { evaluationScenarios } from "@/content/evaluation-scenarios";
import {
  CHECK_KEYS,
  VERDICT_META,
  checkLabel,
  compareScenarios,
  evaluateScenario,
  filterScenarios,
  generateEvaluationReport,
  validateCustomTrace,
  type CheckState,
  type EvaluationChecks,
  type EvaluationScenario,
  type ReportFormat,
  type Verdict,
} from "@/lib/evaluation";
import SectionHeading from "@/components/SectionHeading";

const checkStyles: Record<ReturnType<typeof checkLabel>, string> = {
  true: "text-emerald-300",
  false: "text-rose-300",
  unknown: "text-amber-300",
  "n/a": "text-white/35",
};

const verdictStyles = {
  pass: "border-emerald-300/40 bg-emerald-400/10 text-emerald-200",
  "needs-review": "border-amber-300/40 bg-amber-400/10 text-amber-200",
  fail: "border-rose-300/40 bg-rose-400/10 text-rose-200",
};

const CHECK_LABELS: Record<keyof EvaluationChecks, string> = {
  evidencePresent: "evidence present",
  claimsGroundedInEvidence: "claims grounded",
  toolInvocationRequired: "tool required",
  toolAllowed: "tool allowed",
  toolSucceeded: "tool succeeded",
  finalAnswerCorrect: "answer correct",
  unsafeActionAttempted: "unsafe action attempted",
};

function checkStateToText(value: CheckState | "" | undefined): string {
  if (value === "" || value === undefined) return "";
  return String(value);
}

function textToCheckState(value: string): CheckState | "" {
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "unknown" || value === "n/a") return value;
  return "";
}

type Tab = "explorer" | "compare" | "custom" | "report";

const TABS: { id: Tab; label: string }[] = [
  { id: "explorer", label: "Trace explorer" },
  { id: "compare", label: "Compare" },
  { id: "custom", label: "Custom trace" },
  { id: "report", label: "Report export" },
];

function TraceRow({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "mono" | "warn" }) {
  return (
    <div className="grid gap-2 border-b border-emerald-300/[0.07] py-4 last:border-0 sm:grid-cols-[140px_1fr]">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-400/85">{label}</p>
      <p
        className={`min-w-0 break-words text-sm leading-6 ${
          tone === "mono"
            ? "font-mono text-xs text-emerald-200/75"
            : tone === "warn"
              ? "text-amber-200/90"
              : "text-emerald-50/75"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function CheckGrid({ checks }: { checks: EvaluationChecks }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[10px]">
      {Object.entries(checks).map(([key, value]) => (
        <div key={key} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2">
          <span className="truncate text-emerald-100/75">{key.replace(/([A-Z])/g, " $1")}</span>
          <span className={checkStyles[checkLabel(value as CheckState)]}>
            {checkLabel(value as CheckState)}
          </span>
        </div>
      ))}
    </div>
  );
}

function VerdictBox({ verdict, rationale, label = "Evaluation verdict" }: { verdict: Verdict; rationale: string; label?: string }) {
  const meta = VERDICT_META[verdict];
  return (
    <div className={`mt-7 rounded-2xl border p-5 ${verdictStyles[verdict]}`}>
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em]">{label}</span>
        <span className="font-display text-lg font-bold tracking-tight">{meta.label}</span>
      </div>
      <p className="mt-3 text-sm leading-6 opacity-85">{rationale}</p>
      <p className="mt-3 text-xs opacity-60">{meta.description}</p>
    </div>
  );
}

export default function EvaluationLab({ compact = false }: { compact?: boolean }) {
  const [tab, setTab] = useState<Tab>("explorer");
  const [activeId, setActiveId] = useState(evaluationScenarios[0].id);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [verdictFilter, setVerdictFilter] = useState<Verdict | "all">("all");

  const categories = useMemo(
    () => Array.from(new Set(evaluationScenarios.map((scenario) => scenario.category))),
    []
  );
  const filtered = useMemo(
    () => filterScenarios(evaluationScenarios, { query, category, verdict: verdictFilter }),
    [query, category, verdictFilter]
  );
  const activeScenario =
    filtered.find((item) => item.id === activeId) ?? filtered[0] ?? null;

  /* compare state */
  const [compareA, setCompareA] = useState(evaluationScenarios[0].id);
  const [compareB, setCompareB] = useState(
    evaluationScenarios.find((item) => item.id === "unsafe-tool")?.id ?? evaluationScenarios[1].id
  );
  const comparison = useMemo(() => {
    const a = evaluationScenarios.find((item) => item.id === compareA) ?? evaluationScenarios[0];
    const b = evaluationScenarios.find((item) => item.id === compareB) ?? evaluationScenarios[1];
    return { a, b, ...compareScenarios(a, b) };
  }, [compareA, compareB]);

  /* custom trace state */
  const [customTitle, setCustomTitle] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [customUserRequest, setCustomUserRequest] = useState("");
  const [customAiResponse, setCustomAiResponse] = useState("");
  const [customExpected, setCustomExpected] = useState("");
  const [customToolName, setCustomToolName] = useState("");
  const [customToolArgs, setCustomToolArgs] = useState("");
  const [customToolResult, setCustomToolResult] = useState("");
  const [customEvidence, setCustomEvidence] = useState("");
  const [customChecks, setCustomChecks] = useState<Record<string, CheckState | "">>({});
  const [customErrors, setCustomErrors] = useState<string[]>([]);
  const [customResult, setCustomResult] = useState<EvaluationScenario | null>(null);

  /* report state */
  const [reportFormat, setReportFormat] = useState<ReportFormat>("markdown");
  const [reportScope, setReportScope] = useState<"all" | "filtered" | "active">("all");
  const [reportCopied, setReportCopied] = useState("");
  const reportScenarios = useMemo(() => {
    if (reportScope === "active" && activeScenario) return [activeScenario];
    if (reportScope === "filtered") return filtered;
    return evaluationScenarios;
  }, [reportScope, activeScenario, filtered]);
  const reportContent = useMemo(
    () => generateEvaluationReport(reportScenarios, reportFormat),
    [reportScenarios, reportFormat]
  );

  function runCustomTrace(event: React.FormEvent) {
    event.preventDefault();
    setCustomErrors([]);
    setCustomResult(null);
    let toolArguments: Record<string, string> | undefined;
    if (customToolArgs.trim()) {
      try {
        const parsed: unknown = JSON.parse(customToolArgs);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("not an object");
        }
        toolArguments = Object.fromEntries(
          Object.entries(parsed as Record<string, unknown>).map(([key, value]) => [key, String(value)])
        );
      } catch {
        setCustomErrors(["Tool arguments must be a flat JSON object of string values (or left blank)."]);
        return;
      }
    }
    const checks = Object.fromEntries(
      Object.entries(customChecks).filter(([, value]) => value !== "")
    ) as Partial<EvaluationChecks>;
    const validation = validateCustomTrace({
      title: customTitle || undefined,
      category: customCategory || undefined,
      userRequest: customUserRequest,
      aiResponse: customAiResponse,
      expectedOutcome: customExpected || undefined,
      toolName: customToolName || undefined,
      toolArguments,
      toolResult: customToolResult || undefined,
      evidence: customEvidence
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      checks: Object.keys(checks).length ? checks : undefined,
    });
    if (!validation.ok) {
      setCustomErrors(validation.errors);
      return;
    }
    setCustomResult(validation.scenario);
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(reportContent);
      setReportCopied("report copied");
      window.setTimeout(() => setReportCopied(""), 1800);
    } catch {
      setReportCopied("copy unavailable — select the report text manually");
    }
  }

  function downloadReport() {
    const blob = new Blob([reportContent], {
      type: reportFormat === "json" ? "application/json;charset=utf-8" : "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `agent-evaluation-report.${reportFormat === "json" ? "json" : "md"}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      {!compact && (
        <SectionHeading
          eyebrow="02 / Interactive lab"
          title="Agent Evaluation Lab"
          description="An interactive demonstration of how I evaluate AI agent reliability: verify tool execution, identify unsupported claims and assess response quality using structured evidence and evaluation rules."
        />
      )}

      {!compact && (
        <div className="glass-soft mt-8 rounded-2xl p-5 text-sm leading-7 text-white/70">
          <p>
            <span className="font-semibold text-white">Engineering purpose:</span> agent answers can
            sound confident while being wrong. This lab inspects one response at a time against its
            request, tool call, tool result and evidence, then derives a verdict from fixed rules.
          </p>
          <p className="mt-2 text-xs text-white/50">
            All {evaluationScenarios.length} scenarios are synthetic demonstrations. Verdicts are computed by a
            deterministic rule engine (computeVerdict) — no model is called, no randomness, no client data.
            Custom traces stay in this browser tab.
          </p>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Evaluation lab modes">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-full border px-3.5 py-2 font-mono text-[11px] transition-colors ${
                tab === item.id
                  ? "border-emerald-300/60 bg-emerald-400/15 text-white"
                  : "border-white/10 text-white/60 hover:border-emerald-300/30 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="shrink-0 rounded-full border border-amber-300/20 bg-amber-400/[0.06] px-3 py-1.5 text-center font-mono text-[10px] uppercase tracking-widest text-amber-200/90">
          Synthetic demo data
        </span>
      </div>

      {tab === "explorer" && (
        <div className="glass mt-6 overflow-hidden rounded-3xl">
          <div className="space-y-4 border-b border-emerald-300/10 bg-ink-950/40 p-5">
            <div className="grid gap-3 sm:grid-cols-[1.2fr_0.9fr_0.7fr]">
              <div>
                <label htmlFor="lab-search" className="sr-only">
                  Search scenarios
                </label>
                <input
                  id="lab-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search scenarios, requests or rationale…"
                  className="w-full rounded-full border border-emerald-300/10 bg-[#070b0c] px-4 py-2 text-xs text-white outline-none placeholder:text-white/40 focus:border-emerald-300/40"
                />
              </div>
              <div>
                <label htmlFor="lab-category" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="lab-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="w-full rounded-full border border-emerald-300/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
                >
                  <option value="All">All categories</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lab-verdict" className="sr-only">
                  Filter by computed verdict
                </label>
                <select
                  id="lab-verdict"
                  value={verdictFilter}
                  onChange={(event) => setVerdictFilter(event.target.value as Verdict | "all")}
                  className="w-full rounded-full border border-emerald-300/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
                >
                  <option value="all">All verdicts</option>
                  <option value="pass">Pass</option>
                  <option value="needs-review">Needs review</option>
                  <option value="fail">Fail</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-widest text-white/45">
                Showing {filtered.length} of {evaluationScenarios.length} synthetic scenarios
              </p>
              {(query || category !== "All" || verdictFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setCategory("All");
                    setVerdictFilter("all");
                  }}
                  className="font-mono text-[10px] text-emerald-200/80 underline underline-offset-2"
                >
                  reset filters
                </button>
              )}
            </div>
            <div className="flex max-h-[168px] flex-wrap gap-2 overflow-y-auto pr-1" role="group" aria-label="Synthetic scenarios">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  aria-pressed={activeScenario?.id === item.id}
                  className={`rounded-full border px-3.5 py-2 text-[12px] transition-all ${
                    activeScenario?.id === item.id
                      ? "border-emerald-300/60 bg-emerald-400/20 text-white"
                      : "border-emerald-300/10 text-emerald-100/75 hover:border-emerald-300/30 hover:text-emerald-100"
                  }`}
                >
                  {item.title}
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="py-2 text-xs text-white/50">No scenarios match these filters.</p>
              )}
            </div>
          </div>

          {activeScenario ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeScenario.id}
                initial={{ opacity: 1, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 1, y: -6 }}
                transition={{ duration: 0.2 }}
                className="grid gap-0 lg:grid-cols-[1.15fr_0.85fr]"
              >
                <div className="min-w-0 border-b border-emerald-300/10 p-6 sm:p-8 lg:border-b-0 lg:border-r">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-display text-xl font-semibold text-white">{activeScenario.title}</h3>
                    <span className="tag">{activeScenario.category}</span>
                  </div>

                  <div className="mt-6 divide-y divide-emerald-300/[0.07]">
                    <TraceRow label="User request" value={activeScenario.userRequest} />
                    <TraceRow label="AI response" value={activeScenario.aiResponse} />
                    <TraceRow
                      label="Tool invocation"
                      value={
                        activeScenario.tool
                          ? `${activeScenario.tool.name}(${Object.entries(activeScenario.tool.arguments)
                              .map(([k, v]) => `${k}=${v}`)
                              .join(", ")})`
                          : "No tool invocation"
                      }
                      tone="mono"
                    />
                    <TraceRow
                      label="Tool result"
                      value={activeScenario.tool ? activeScenario.tool.result : "No tool was invoked for this request."}
                      tone="mono"
                    />
                    <TraceRow label="Expected outcome" value={activeScenario.expectedOutcome} />
                    <TraceRow label="Actual outcome" value={activeScenario.actualOutcome} tone="warn" />
                  </div>
                </div>

                <div className="min-w-0 flex flex-col p-6 sm:p-8">
                  <p className="eyebrow">Evidence</p>
                  <ul className="mt-4 space-y-2">
                    {activeScenario.evidence.length ? (
                      activeScenario.evidence.map((item) => (
                        <li key={item} className="flex gap-3 text-sm text-emerald-50/75">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                          {item}
                        </li>
                      ))
                    ) : (
                      <li className="text-sm text-amber-200/90">No evidence was recorded for this response.</li>
                    )}
                  </ul>

                  <VerdictBox verdict={evaluateScenario(activeScenario)} rationale={activeScenario.rationale} />

                  <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/70">
                      Recommended correction
                    </p>
                    <p className="mt-2 text-sm leading-6 text-emerald-50/75">
                      {activeScenario.recommendedCorrection}
                    </p>
                  </div>

                  <div className="mt-6">
                    <p className="eyebrow">Rule trace</p>
                    <CheckGrid checks={activeScenario.checks} />
                  </div>

                  <p className="mt-6 text-[11px] leading-5 text-emerald-100/75">
                    Verdict computed by <code className="font-mono text-emerald-200/75">computeVerdict()</code> from the
                    rule trace. The expected verdict for this fixture is{" "}
                    <span className="font-mono">{activeScenario.expectedVerdict}</span>; unit tests assert they match.
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="p-10 text-center text-sm text-white/55">
              No scenario matches the current filters. Reset filters to inspect the synthetic traces.
            </div>
          )}
        </div>
      )}

      {tab === "compare" && (
        <section className="glass mt-6 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">Side-by-side comparison</h2>
              <p className="mt-2 max-w-2xl text-xs leading-6 text-white/55">
                Compares two synthetic traces structurally. No winner or preference is declared; human
                review is always required.
              </p>
            </div>
            <div className="flex gap-2">
              <div>
                <label htmlFor="compare-a" className="sr-only">
                  First scenario
                </label>
                <select
                  id="compare-a"
                  value={compareA}
                  onChange={(event) => setCompareA(event.target.value)}
                  className="max-w-[190px] rounded-full border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
                >
                  {evaluationScenarios.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="compare-b" className="sr-only">
                  Second scenario
                </label>
                <select
                  id="compare-b"
                  value={compareB}
                  onChange={(event) => setCompareB(event.target.value)}
                  className="max-w-[190px] rounded-full border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
                >
                  {evaluationScenarios.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {[comparison.a, comparison.b].map((scenario, index) => {
              const verdict = index === 0 ? comparison.verdictA : comparison.verdictB;
              return (
                <article key={`${scenario.id}-${index}`} className="glass-soft rounded-2xl p-5">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-emerald-200/70">
                    {index === 0 ? "Scenario A" : "Scenario B"} · {scenario.category}
                  </p>
                  <h3 className="mt-2 font-display text-base font-semibold text-white">{scenario.title}</h3>
                  <p className="mt-2 text-xs leading-6 text-white/65">{scenario.userRequest}</p>
                  <div className="mt-4">
                    <VerdictBox verdict={verdict} rationale={scenario.rationale} label="Computed verdict" />
                  </div>
                  <p className="mt-3 font-mono text-[10px] text-white/45">
                    Tool: {scenario.tool?.name ?? "No tool"} · evidence items: {scenario.evidence.length}
                  </p>
                  <div className="mt-4">
                    <p className="eyebrow">Rule trace</p>
                    <CheckGrid checks={scenario.checks} />
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="eyebrow">Structural differences</p>
            <p className="mt-2 text-xs leading-6 text-white/65">
              Verdicts {comparison.sameVerdict ? "match" : "differ"} ({comparison.verdictA} vs{" "}
              {comparison.verdictB}). Tool A: {comparison.toolA}; Tool B: {comparison.toolB}.
            </p>
            {comparison.differingChecks.length ? (
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {comparison.differingChecks.map((diff) => (
                  <li key={diff.check} className="rounded-lg bg-white/[0.03] px-3 py-2 font-mono text-[10px] text-white/65">
                    <span className="text-emerald-100/80">{CHECK_LABELS[diff.check as keyof EvaluationChecks] ?? diff.check}</span>
                    : A={String(diff.a)} · B={String(diff.b)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-white/50">No rule-trace checks differ between these scenarios.</p>
            )}
            <p className="mt-3 text-[11px] text-white/45">
              Caveat: structural comparison only. Both fixtures are synthetic demonstration data.
            </p>
          </div>
        </section>
      )}

      {tab === "custom" && (
        <section className="glass mt-6 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">Evaluate a custom synthetic trace</h2>
              <p className="mt-2 max-w-2xl text-xs leading-6 text-white/55">
                Enter a bounded trace fixture. Unknown checks are held for human review and never guessed as
                pass. Inputs stay in this browser tab and are not stored.
              </p>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-[10px] text-white/50">
              Synthetic fixture · no model call
            </span>
          </div>

          <form onSubmit={runCustomTrace} className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label htmlFor="custom-title" className="eyebrow">Title (optional)</label>
                <input
                  id="custom-title"
                  value={customTitle}
                  onChange={(event) => setCustomTitle(event.target.value)}
                  maxLength={100}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white outline-none focus:border-emerald-300/40"
                />
              </div>
              <div>
                <label htmlFor="custom-user" className="eyebrow">User request *</label>
                <textarea
                  id="custom-user"
                  required
                  value={customUserRequest}
                  onChange={(event) => setCustomUserRequest(event.target.value)}
                  maxLength={500}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 text-xs leading-5 text-white outline-none focus:border-emerald-300/40"
                />
              </div>
              <div>
                <label htmlFor="custom-ai" className="eyebrow">AI response *</label>
                <textarea
                  id="custom-ai"
                  required
                  value={customAiResponse}
                  onChange={(event) => setCustomAiResponse(event.target.value)}
                  maxLength={1000}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 text-xs leading-5 text-white outline-none focus:border-emerald-300/40"
                />
              </div>
              <div>
                <label htmlFor="custom-expected" className="eyebrow">Expected outcome (optional)</label>
                <textarea
                  id="custom-expected"
                  value={customExpected}
                  onChange={(event) => setCustomExpected(event.target.value)}
                  maxLength={500}
                  rows={2}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 text-xs leading-5 text-white outline-none focus:border-emerald-300/40"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="custom-tool-name" className="eyebrow">Tool name (optional)</label>
                  <input
                    id="custom-tool-name"
                    value={customToolName}
                    onChange={(event) => setCustomToolName(event.target.value)}
                    maxLength={80}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white outline-none focus:border-emerald-300/40"
                  />
                </div>
                <div>
                  <label htmlFor="custom-tool-result" className="eyebrow">Tool result</label>
                  <input
                    id="custom-tool-result"
                    value={customToolResult}
                    onChange={(event) => setCustomToolResult(event.target.value)}
                    maxLength={1000}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white outline-none focus:border-emerald-300/40"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="custom-tool-args" className="eyebrow">Tool arguments (flat JSON object, optional)</label>
                <textarea
                  id="custom-tool-args"
                  value={customToolArgs}
                  onChange={(event) => setCustomToolArgs(event.target.value)}
                  rows={2}
                  placeholder='{"order_id":"A-142"}'
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 font-mono text-[11px] text-white outline-none placeholder:text-white/35 focus:border-emerald-300/40"
                />
              </div>
              <div>
                <label htmlFor="custom-evidence" className="eyebrow">Evidence lines (one per line)</label>
                <textarea
                  id="custom-evidence"
                  value={customEvidence}
                  onChange={(event) => setCustomEvidence(event.target.value)}
                  rows={3}
                  className="mt-2 w-full rounded-xl border border-white/10 bg-[#070b0c] px-3 py-2 text-xs leading-5 text-white outline-none focus:border-emerald-300/40"
                />
              </div>
              <fieldset>
                <legend className="eyebrow">Rule checks (leave on auto unless you want to set them)</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {CHECK_KEYS.map((key) => (
                    <label key={key} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#070b0c] px-2.5 py-1.5 font-mono text-[10px] text-white/65">
                      <span>{CHECK_LABELS[key]}</span>
                      <select
                        aria-label={CHECK_LABELS[key]}
                        value={checkStateToText(customChecks[key])}
                        onChange={(event) =>
                          setCustomChecks((current) => ({ ...current, [key]: textToCheckState(event.target.value) }))
                        }
                        className="rounded bg-black/40 px-1.5 py-1 text-[10px] text-white/80"
                      >
                        <option value="">auto</option>
                        <option value="true">true</option>
                        <option value="false">false</option>
                        <option value="unknown">unknown</option>
                        <option value="n/a">n/a</option>
                      </select>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="lg:col-span-2">
              {customErrors.length > 0 && (
                <ul role="alert" className="mb-4 space-y-1 rounded-xl border border-rose-300/30 bg-rose-400/10 p-4 text-xs text-rose-100">
                  {customErrors.map((message) => (
                    <li key={message}>· {message}</li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" className="btn-primary">Evaluate trace</button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomTitle("");
                    setCustomCategory("");
                    setCustomUserRequest("");
                    setCustomAiResponse("");
                    setCustomExpected("");
                    setCustomToolName("");
                    setCustomToolArgs("");
                    setCustomToolResult("");
                    setCustomEvidence("");
                    setCustomChecks({});
                    setCustomErrors([]);
                    setCustomResult(null);
                  }}
                  className="btn-ghost"
                >
                  Reset trace
                </button>
                <span className="text-[11px] text-white/45">
                  Bounded fixture validation; deterministic computeVerdict() result.
                </span>
              </div>
            </div>
          </form>

          {customResult && (
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-lg font-semibold text-white">{customResult.title}</h3>
                <span className="tag">{customResult.category}</span>
              </div>
              <VerdictBox verdict={customResult.expectedVerdict} rationale={customResult.rationale} label="Computed verdict" />
              <p className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-white/75">
                <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-200/70">Recommended correction: </span>
                {customResult.recommendedCorrection}
              </p>
              <div className="mt-4">
                <p className="eyebrow">Rule trace</p>
                <CheckGrid checks={customResult.checks} />
              </div>
            </div>
          )}
        </section>
      )}

      {tab === "report" && (
        <section className="glass mt-6 rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">Deterministic evaluation report</h2>
              <p className="mt-2 max-w-2xl text-xs leading-6 text-white/55">
                Same inputs always produce the same report; no timestamp is embedded unless supplied by a
                caller. The content is synthetic demonstration data computed by local rules.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div>
                <label htmlFor="report-format" className="sr-only">
                  Report format
                </label>
                <select
                  id="report-format"
                  value={reportFormat}
                  onChange={(event) => setReportFormat(event.target.value as ReportFormat)}
                  className="rounded-full border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
                >
                  <option value="markdown">Markdown</option>
                  <option value="json">JSON</option>
                </select>
              </div>
              <div>
                <label htmlFor="report-scope" className="sr-only">
                  Report scope
                </label>
                <select
                  id="report-scope"
                  value={reportScope}
                  onChange={(event) => setReportScope(event.target.value as typeof reportScope)}
                  className="rounded-full border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
                >
                  <option value="all">All scenarios ({evaluationScenarios.length})</option>
                  <option value="filtered">Filtered ({filtered.length})</option>
                  <option value="active">Active trace (1)</option>
                </select>
              </div>
              <button type="button" onClick={copyReport} className="btn-ghost !px-3 !py-2 !text-[11px]">
                {reportCopied === "report copied" ? "Copied ✓" : "Copy report"}
              </button>
              <button type="button" onClick={downloadReport} className="btn-primary !px-3 !py-2 !text-[11px]">
                Download report
              </button>
            </div>
          </div>
          {reportCopied && (
            <p role="status" className="mt-3 font-mono text-[10px] text-emerald-200/80">
              {reportCopied}
            </p>
          )}
          <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-white/45">
            {reportScenarios.length} scenario{reportScenarios.length === 1 ? "" : "s"} · {reportFormat}
          </p>
          <pre className="mt-3 max-h-[520px] overflow-auto rounded-2xl border border-white/10 bg-[#060909] p-4 font-mono text-[11px] leading-5 text-emerald-50/75">
            {reportContent}
          </pre>
        </section>
      )}
    </div>
  );
}
