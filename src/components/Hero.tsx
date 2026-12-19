"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import AgentSceneClient from "@/components/AgentSceneClient";
import { portfolio } from "@/content/portfolio";
import { traceStages, correctedResponse, type TraceStage } from "@/content/trace";

export default function Hero() {
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState<TraceStage["id"]>("verdict");
  const [paused, setPaused] = useState(Boolean(reducedMotion));
  const stage = traceStages.find((item) => item.id === active)!;
  const activeIndex = traceStages.findIndex((item) => item.id === active);

  function advance(id: TraceStage["id"]) {
    setActive(id);
  }

  return (
    <section id="top" className="relative overflow-hidden pt-[76px]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_32%,rgba(16,185,129,0.10),transparent_45%)]" />
      <div className="grid-texture pointer-events-none absolute inset-0" />

      <div className="container-wide relative grid items-center gap-12 py-16 lg:grid-cols-[1fr_0.93fr] lg:gap-14 lg:py-24">
        <div>
          <p className="eyebrow mb-6 flex items-center gap-3">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
            {portfolio.name} · {portfolio.location}
          </p>

          <h1 className="font-display text-[2.4rem] font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
            {portfolio.headline}
          </h1>

          <motion.p
            initial={{ opacity: 1, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="mt-7 max-w-xl text-lg leading-8 text-white/75"
          >
            {portfolio.lead}
          </motion.p>

          <p className="mt-5 max-w-xl text-sm leading-7 text-white/70">{portfolio.summary}</p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#projects" className="btn-primary">
              See my work
              <span aria-hidden>↗</span>
            </a>
            <a href="/lab" className="btn-ghost">
              Try the Evaluation Lab
            </a>
          </div>

          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/70">
            <a href="#work" className="underline-offset-4 hover:text-emerald-100 hover:underline">
              Evaluation experience
            </a>
            <a href="#credentials" className="underline-offset-4 hover:text-emerald-100 hover:underline">
              Verified credentials
            </a>
            <a href="#current" className="underline-offset-4 hover:text-emerald-100 hover:underline">
              Current work
            </a>
          </div>
        </div>

        <div className="glass overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-200/75">
                Evaluation trace · example
              </p>
              <p className="mt-1 text-sm font-medium text-white">“Open Finder” — claimed success, timed out</p>
            </div>
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-pressed={paused}
              className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 font-mono text-[10px] text-white/70 hover:border-emerald-200/40"
            >
              {paused ? "Resume" : "Pause"}
            </button>
          </div>

          <div className="relative h-[240px] border-b border-white/[0.07] bg-[#080c0d] sm:h-[280px]">
            <AgentSceneClient active={active} onSelect={advance} paused={paused} />
            <p className="pointer-events-none absolute bottom-3 left-4 font-mono text-[10px] text-white/70">
              Select a stage to step through the trace
            </p>
          </div>

          <div className="grid grid-cols-4 gap-px border-b border-white/[0.07] bg-white/[0.06]">
            {traceStages.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => advance(item.id)}
                aria-pressed={active === item.id}
                className={`bg-[#090d0e] px-2 py-3 text-[11px] font-semibold transition-colors ${
                  active === item.id
                    ? "bg-emerald-200/10 text-emerald-100"
                    : "text-white/70 hover:text-white/80"
                }`}
              >
                <span className="mr-1 font-mono text-[9px] text-emerald-200/75">0{index + 1}</span>
                {item.label}
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-white">{stage.caption}</h2>
              <span
                className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-widest ${
                  active === "verdict"
                    ? "border-rose-300/40 bg-rose-300/10 text-rose-100"
                    : active === "evidence"
                      ? "border-amber-300/40 bg-amber-300/10 text-amber-100"
                      : "border-emerald-300/30 bg-emerald-300/10 text-emerald-100"
                }`}
              >
                {active === "verdict" ? "Unsupported claim" : stage.label}
              </span>
            </div>
            <p className="mt-3 text-sm leading-7 text-white/70">{stage.detail}</p>

            <div className="mt-5 rounded-2xl border border-amber-300/25 bg-amber-300/[0.06] p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-100/80">
                Missing evidence
              </p>
              <p className="mt-2 text-sm text-amber-50/80">
                No tool result confirms that Finder launched. A success claim has no support.
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-emerald-300/25 bg-emerald-300/[0.05] p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-100/75">
                Corrected response
              </p>
              <p className="mt-2 text-sm text-emerald-50/80">{correctedResponse}</p>
            </div>

            <div className="mt-5 flex items-center justify-between gap-4">
              <p className="font-mono text-[10px] text-white/70">
                Stage {activeIndex + 1} of {traceStages.length} · synthetic example
              </p>
              <a href="/lab" className="text-sm font-semibold text-emerald-200 underline-offset-4 hover:underline">
                Explore the lab →
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
