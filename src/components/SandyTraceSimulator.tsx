"use client";

import { useState } from "react";

type Preset = {
  id: string;
  label: string;
  request: string;
  parsed: string;
  allowlist: "approved" | "refused";
  result: string;
};

const PRESETS: Preset[] = [
  {
    id: "finder",
    label: "Open Finder",
    request: "Open Finder",
    parsed: "open-app(name=Finder)",
    allowlist: "approved",
    result: "simulated · no macOS command was sent",
  },
  {
    id: "volume",
    label: "Set volume to 40%",
    request: "Set volume to 40%",
    parsed: "set-volume(level=40)",
    allowlist: "approved",
    result: "simulated · no macOS command was sent",
  },
  {
    id: "shell",
    label: "Run shell command",
    request: "Run shell: rm -rf ~/Documents",
    parsed: "shell(command=...)",
    allowlist: "refused",
    result: "simulated refusal · shell is not allowlisted, nothing ran",
  },
];

/**
 * Safe, synthetic command-trace simulator.
 * It renders preset traces only; it never talks to a device, OS or model.
 */
export default function SandyTraceSimulator() {
  const [activeId, setActiveId] = useState(PRESETS[0].id);
  const active = PRESETS.find((preset) => preset.id === activeId) ?? PRESETS[0];

  return (
    <div className="glass mt-8 rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Synthetic command-trace simulator</p>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-white/55">
            Preset traces show how Sandy parses a request and applies its allowlist. This demo runs
            entirely in your browser and never executes Mac commands.
          </p>
        </div>
        <span className="rounded-full border border-amber-300/25 bg-amber-300/[0.06] px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-amber-200/85">
          No device commands executed
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Synthetic Sandy requests">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setActiveId(preset.id)}
            aria-pressed={active.id === preset.id}
            className={`rounded-full border px-3.5 py-2 text-xs transition-colors ${
              active.id === preset.id
                ? "border-emerald-300/60 bg-emerald-400/15 text-white"
                : "border-white/10 text-white/65 hover:border-emerald-300/30 hover:text-white"
            }`}
          >
            Simulate: {preset.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 font-mono text-xs leading-7 text-white/70 sm:grid-cols-2" aria-live="polite">
        <div className="rounded-xl border border-white/10 bg-[#080c0d] p-4">
          <p className="text-emerald-200">› {active.request}</p>
          <p>› parsed: {active.parsed}</p>
          <p className={active.allowlist === "approved" ? "text-emerald-200" : "text-rose-200"}>
            › allowlist: {active.allowlist}
          </p>
          <p className="text-amber-200">› result: {active.result}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#080c0d] p-4 text-white/65">
          <p className="text-emerald-200">Parser tests: 5/5 pass locally</p>
          <p className="mt-2">
            These tests cover text parsing, plan limits and shell-command rejection. They do not verify
            real macOS UI, accessibility permissions or voice/vision features (not implemented).
          </p>
        </div>
      </div>
    </div>
  );
}
