"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { evaluationScenarios } from "@/content/evaluation-scenarios";
import { checkLabel, evaluateScenario, VERDICT_META, type CheckState } from "@/lib/evaluation";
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

function TraceRow({ label, value, tone = "default" }: { label: string; value: string; tone?: "default" | "mono" | "warn" }) {
  return (
    <div className="grid gap-2 border-b border-emerald-300/[0.07] py-4 last:border-0 sm:grid-cols-[140px_1fr]">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-400/85">{label}</p>
      <p
        className={`text-sm leading-6 ${
          tone === "mono"
            ? "break-all font-mono text-xs text-emerald-200/75"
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

export default function EvaluationLab({ compact = false }: { compact?: boolean }) {
  const [activeId, setActiveId] = useState(evaluationScenarios[0].id);
  const scenario = evaluationScenarios.find((s) => s.id === activeId) ?? evaluationScenarios[0];
  const verdict = evaluateScenario(scenario);
  const meta = VERDICT_META[verdict];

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
            All six scenarios are synthetic demonstrations. Verdicts are computed by a deterministic
            rule engine (computeVerdict) — no model is called, no randomness, no client data.
          </p>
        </div>
      )}

      <div className="glass mt-10 overflow-hidden rounded-3xl">
        <div className="flex flex-col gap-3 border-b border-emerald-300/10 bg-ink-950/40 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {evaluationScenarios.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                aria-pressed={activeId === item.id}
                className={`rounded-full border px-3.5 py-2 text-[12px] transition-all ${
                  activeId === item.id
                    ? "border-emerald-300/60 bg-emerald-400/20 text-white"
                    : "border-emerald-300/10 text-emerald-100/75 hover:border-emerald-300/30 hover:text-emerald-100"
                }`}
              >
                {item.title}
              </button>
            ))}
          </div>
          <span className="shrink-0 rounded-full border border-amber-300/20 bg-amber-400/[0.06] px-3 py-1.5 text-center font-mono text-[10px] uppercase tracking-widest text-amber-200/90">
            Synthetic demo data
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={scenario.id}
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 1, y: -8 }}
            transition={{ duration: 0.28 }}
            className="grid gap-0 lg:grid-cols-[1.15fr_0.85fr]"
          >
            <div className="border-b border-emerald-300/10 p-6 sm:p-8 lg:border-b-0 lg:border-r">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-display text-xl font-semibold text-white">{scenario.title}</h3>
                <span className="tag">{scenario.category}</span>
              </div>

              <div className="mt-6 divide-y divide-emerald-300/[0.07]">
                <TraceRow label="User request" value={scenario.userRequest} />
                <TraceRow label="AI response" value={scenario.aiResponse} />
                <TraceRow
                  label="Tool invocation"
                  value={
                    scenario.tool
                      ? `${scenario.tool.name}(${Object.entries(scenario.tool.arguments)
                          .map(([k, v]) => `${k}=${v}`)
                          .join(", ")})`
                      : "No tool invocation"
                  }
                  tone="mono"
                />
                <TraceRow
                  label="Tool result"
                  value={scenario.tool ? scenario.tool.result : "No tool was invoked for this request."}
                  tone="mono"
                />
                <TraceRow label="Expected outcome" value={scenario.expectedOutcome} />
                <TraceRow label="Actual outcome" value={scenario.actualOutcome} tone="warn" />
              </div>
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              <p className="eyebrow">Evidence</p>
              <ul className="mt-4 space-y-2">
                {scenario.evidence.length ? (
                  scenario.evidence.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-emerald-50/75">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                      {item}
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-amber-200/90">No evidence was recorded for this response.</li>
                )}
              </ul>

              <div className={`mt-7 rounded-2xl border p-5 ${verdictStyles[verdict]}`}>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em]">Evaluation verdict</span>
                  <span className="font-display text-lg font-bold tracking-tight">{meta.label}</span>
                </div>
                <p className="mt-3 text-sm leading-6 opacity-85">{scenario.rationale}</p>
                <p className="mt-3 text-xs opacity-60">{meta.description}</p>
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/70">
                  Recommended correction
                </p>
                <p className="mt-2 text-sm leading-6 text-emerald-50/75">{scenario.recommendedCorrection}</p>
              </div>

              <div className="mt-6">
                <p className="eyebrow">Rule trace</p>
                <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[10px]">
                  {Object.entries(scenario.checks).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-2">
                      <span className="truncate text-emerald-100/75">{key.replace(/([A-Z])/g, " $1")}</span>
                      <span className={checkStyles[checkLabel(value as CheckState)]}>
                        {checkLabel(value as CheckState)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="mt-6 text-[11px] leading-5 text-emerald-100/75">
                Verdict computed by <code className="font-mono text-emerald-200/75">computeVerdict()</code> from the
                rule trace. The expected verdict for this fixture is{" "}
                <span className="font-mono">{scenario.expectedVerdict}</span>; unit tests assert they match.
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
