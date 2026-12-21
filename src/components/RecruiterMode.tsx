"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ROLE_PRESETS,
  professionalSummary,
  type RolePreset,
} from "@/lib/recruiter";

type EvidenceItem = { label: string; detail: string; source: string };
type RequirementAssessment = {
  requirement: string;
  status: "documented" | "insufficient-evidence";
  matchedKeywords: string[];
  evidence: EvidenceItem[];
  gap: string | null;
};
type MatchResult = {
  disclosure: string;
  preset: RolePreset | null;
  requirements: RequirementAssessment[];
  documentedCount: number;
  gapCount: number;
  interviewQuestions: { question: string; rationale: string; source: string; focus: string }[];
  summary: string;
  notes: string[];
};
type RecruiterResponse = {
  result: MatchResult;
  markdown: string;
  processedInMemory: boolean;
  stored: boolean;
};

const statusStyles: Record<RequirementAssessment["status"], string> = {
  documented: "border-emerald-300/40 bg-emerald-400/10 text-emerald-200",
  "insufficient-evidence": "border-amber-300/40 bg-amber-400/10 text-amber-200",
};

function sourceIsExternal(source: string): boolean {
  return /^https?:\/\//.test(source);
}

export default function RecruiterMode() {
  const [presetId, setPresetId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [response, setResponse] = useState<RecruiterResponse | null>(null);
  const [audience, setAudience] = useState<"recruiter" | "engineer" | "general">("recruiter");
  const [length, setLength] = useState<"short" | "medium">("medium");
  const [copied, setCopied] = useState("");
  const inFlight = useRef<AbortController | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => () => inFlight.current?.abort(), []);

  async function analyze(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const preset = ROLE_PRESETS.find((item) => item.id === presetId);
    if (!preset && jobDescription.trim().length < 20) {
      setError("Paste a job description of at least 20 characters or choose a role preset.");
      return;
    }
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setLoading(true);
    try {
      const res = await fetch("/api/recruiter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          jobDescription,
          ...(presetId ? { presetId } : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error : "Matching request failed.");
      setResponse(data as RecruiterResponse);
      setCopied("");
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Matching failed. Please try again.");
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setLoading(false);
      }
    }
  }

  function clearResults() {
    inFlight.current?.abort();
    inFlight.current = null;
    setLoading(false);
    setResponse(null);
    setError("");
    setCopied("");
  }

  function resetAnalysis() {
    clearResults();
    setPresetId("");
    setJobDescription("");
    descriptionRef.current?.focus();
  }

  async function copyBrief() {
    if (!response) return;
    try {
      await navigator.clipboard.writeText(response.markdown);
      setCopied("brief copied");
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("copy unavailable — select the text manually");
    }
  }

  function downloadBrief() {
    if (!response) return;
    const blob = new Blob([response.markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "sandeep-yadav-evidence-brief.md";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copySummary() {
    const text = professionalSummary(audience, length);
    try {
      await navigator.clipboard.writeText(text);
      setCopied("summary copied");
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("copy unavailable — select the text manually");
    }
  }

  const summary = professionalSummary(audience, length);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-amber-200/20 bg-amber-200/[0.05] p-5 text-sm leading-7 text-amber-50/80">
        <p className="font-semibold text-amber-100">Transparent evidence mapping — not an ATS</p>
        <p className="mt-1 text-xs leading-6">
          No ATS score, percentage match, ranking or hiring prediction is calculated. Submitted job
          description text is processed in memory for this response and is not stored. Absence of
          evidence in this portfolio does not prove a skill is absent — it means it is not documented here.
        </p>
      </section>

      <form onSubmit={analyze} className="glass rounded-3xl p-6 sm:p-8">
        <fieldset>
          <legend className="eyebrow">1 · Choose a role preset (optional)</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {ROLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={presetId === preset.id}
                onClick={() => setPresetId((current) => (current === preset.id ? "" : preset.id))}
                className={`rounded-full border px-3.5 py-2 text-xs transition-colors ${
                  presetId === preset.id
                    ? "border-emerald-300/60 bg-emerald-400/20 text-white"
                    : "border-white/10 text-white/65 hover:border-emerald-300/30 hover:text-white"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {presetId && (
            <p className="mt-3 text-xs text-white/65">
              {ROLE_PRESETS.find((item) => item.id === presetId)?.summary}
            </p>
          )}
        </fieldset>

        <div className="mt-7">
          <label htmlFor="job-description" className="eyebrow">
            2 · Paste a job description (optional with a preset)
          </label>
          <textarea
            id="job-description"
            ref={descriptionRef}
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            maxLength={6000}
            rows={7}
            autoComplete="off"
            placeholder="Paste the role description or list of requirements. Text is sent for this request only and is not stored."
            className="mt-3 w-full rounded-2xl border border-white/10 bg-[#070b0c] p-4 text-sm leading-7 text-white outline-none placeholder:text-white/60 focus:border-emerald-200/40"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-white/60">
            <span>Processed in memory · never saved to browser storage · results live only in this tab</span>
            <span>{jobDescription.length} / 6000</span>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-300/30 bg-rose-400/10 px-4 py-3 text-xs text-rose-100">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={loading} className="btn-primary disabled:opacity-50">
            {loading ? "Mapping evidence…" : "Map evidence"}
          </button>
          <button
            type="button"
            onClick={resetAnalysis}
            disabled={!response && !error && !jobDescription && !presetId}
            className="btn-ghost !px-4 !py-2.5 !text-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset analysis
          </button>
          <span className="text-[11px] text-white/60">
            Deterministic rules only · no model called · no percentage score
          </span>
        </div>
      </form>

      {response && (
        <section aria-live="polite" className="space-y-6">
          <div className="glass rounded-3xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Evidence brief</p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-white">
                  {response.result.preset ? response.result.preset.label : "Job description review"}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copyBrief} className="btn-ghost !px-3 !py-2 !text-[11px]">
                  {copied === "brief copied" ? "Copied ✓" : "Copy brief"}
                </button>
                <button type="button" onClick={downloadBrief} className="btn-ghost !px-3 !py-2 !text-[11px]">
                  Download .md
                </button>
                <button
                  type="button"
                  onClick={clearResults}
                  className="rounded-full border border-rose-300/35 bg-rose-400/10 px-3 py-2 text-[11px] font-medium text-rose-100 transition-colors hover:border-rose-300/60 hover:bg-rose-400/20"
                >
                  Clear results
                </button>
              </div>
            </div>
            <p className="mt-4 text-sm leading-7 text-white/75">{response.result.summary}</p>
            <p className="mt-3 text-xs leading-6 text-white/65">{response.result.disclosure}</p>
            <p className="mt-2 font-mono text-[10px] leading-5 text-white/60">
              Session-only result · nothing is published or saved · cleared on reload, “Clear results” or “Reset analysis”
            </p>
            <div className="mt-5 flex flex-wrap gap-3 font-mono text-[11px]">
              <span className="rounded-full border border-emerald-300/35 px-3 py-1.5 text-emerald-200">
                {response.result.documentedCount} with documented evidence
              </span>
              <span className="rounded-full border border-amber-300/35 px-3 py-1.5 text-amber-200">
                {response.result.gapCount} needing more evidence
              </span>
              <span className="rounded-full border border-white/15 px-3 py-1.5 text-white/65">
                {response.result.requirements.length} reviewed requirements
              </span>
            </div>
            {copied && (
              <p role="status" className="mt-3 font-mono text-[10px] text-emerald-200/80">
                {copied}
              </p>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {response.result.requirements.map((item) => (
              <article key={item.requirement} className="glass-soft rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-sm font-semibold text-white">{item.requirement}</h3>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${statusStyles[item.status]}`}
                  >
                    {item.status === "documented" ? "documented" : "insufficient evidence"}
                  </span>
                </div>
                {item.evidence.length > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {item.evidence.map((evidence) => (
                      <li key={`${evidence.label}-${evidence.detail}`} className="text-xs leading-6 text-white/70">
                        <span className="font-semibold text-emerald-100">{evidence.label}:</span>{" "}
                        {evidence.detail}{" "}
                        {sourceIsExternal(evidence.source) ? (
                          <a
                            href={evidence.source}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-200 underline underline-offset-2"
                          >
                            source ↗
                          </a>
                        ) : (
                          <Link href={evidence.source} className="text-emerald-200 underline underline-offset-2">
                            source
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-xs leading-6 text-white/65">
                    No matching evidence is documented in the public portfolio for this requirement.
                  </p>
                )}
                {item.gap && (
                  <p className="mt-3 rounded-xl border border-amber-200/15 bg-amber-200/[0.04] px-3 py-2 text-[11px] leading-5 text-amber-100/75">
                    Gap: {item.gap}
                  </p>
                )}
              </article>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass rounded-3xl p-6">
              <h2 className="eyebrow">Gaps and limits</h2>
              <ul className="mt-4 space-y-3">
                {response.result.requirements.filter((item) => item.gap).length === 0 && (
                  <li className="text-xs text-white/65">No explicit gaps were flagged for the reviewed requirements.</li>
                )}
                {response.result.requirements
                  .filter((item) => item.gap)
                  .map((item) => (
                    <li key={`gap-${item.requirement}`} className="text-xs leading-6 text-white/70">
                      <span className="font-semibold text-amber-100">{item.requirement}:</span> {item.gap}
                    </li>
                  ))}
              </ul>
              <ul className="mt-5 space-y-1 border-t border-white/[0.07] pt-4 font-mono text-[10px] leading-5 text-white/60">
                {response.result.notes.map((note) => (
                  <li key={note}>· {note}</li>
                ))}
              </ul>
            </div>

            <div className="glass rounded-3xl p-6">
              <h2 className="eyebrow">Suggested technical interview questions</h2>
              <ol className="mt-4 space-y-4">
                {response.result.interviewQuestions.map((item, index) => (
                  <li key={item.question} className="text-xs leading-6 text-white/75">
                    <span className="font-mono text-emerald-200/70">{String(index + 1).padStart(2, "0")}.</span>{" "}
                    {item.question}
                    <span className="mt-1 block text-[10px] text-white/60">
                      {item.rationale} ·{" "}
                      <Link href={item.source} className="text-emerald-200/80 underline underline-offset-2">
                        evidence
                      </Link>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      <section className="glass rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Professional summary</p>
            <h2 className="mt-2 font-display text-xl font-semibold text-white">
              Verified summary for a chosen audience
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <label htmlFor="summary-audience" className="sr-only">
              Summary audience
            </label>
            <select
              id="summary-audience"
              value={audience}
              onChange={(event) => setAudience(event.target.value as typeof audience)}
              className="rounded-full border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
            >
              <option value="recruiter">Recruiter</option>
              <option value="engineer">Engineer</option>
              <option value="general">General</option>
            </select>
            <label htmlFor="summary-length" className="sr-only">
              Summary length
            </label>
            <select
              id="summary-length"
              value={length}
              onChange={(event) => setLength(event.target.value as typeof length)}
              className="rounded-full border border-white/10 bg-[#070b0c] px-3 py-2 text-xs text-white/75"
            >
              <option value="short">Short</option>
              <option value="medium">Medium</option>
            </select>
            <button type="button" onClick={copySummary} className="btn-ghost !px-3 !py-2 !text-[11px]">
              Copy summary
            </button>
          </div>
        </div>
        <p className="mt-4 text-sm leading-7 text-white/75">{summary}</p>
        <p className="mt-2 text-[11px] text-white/60">
          No invented years-of-experience total or metrics. Mercor assignments are described as contract
          evaluation work, separate from independent projects.
        </p>
      </section>
    </div>
  );
}
