"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { agentNodes } from "@/components/AgentScene";
import AgentSceneClient from "@/components/AgentSceneClient";
import { site } from "@/content/site";

const stats = [
  { value: "3", label: "Featured projects" },
  { value: "230+", label: "Evaluation tasks" },
  { value: "5/5", label: "Parser tests passing" },
  { value: "1", label: "Verified certificate" },
];

const fadeUp = {
  hidden: { opacity: 1, y: 18 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.08 * i, duration: 0.6, ease: "easeOut" as const },
  }),
};

export default function Hero() {
  const [selected, setSelected] = useState<string | null>("agent");
  const [paused, setPaused] = useState(false);
  const node = agentNodes.find((n) => n.id === selected);

  return (
    <section id="top" className="relative overflow-hidden pt-[72px]">
      <div className="radial-glow pointer-events-none absolute inset-0 -top-40" />
      <div className="grid-texture pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-emerald-600/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 top-1/4 h-80 w-80 rounded-full bg-teal-500/10 blur-[110px]" />

      <div className="container-wide relative grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:py-24">
        <div>
          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0}
            className="eyebrow mb-5 flex items-center gap-3"
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-glow" />
            {site.availability}
          </motion.p>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="font-display text-[2.6rem] font-semibold leading-[1.04] tracking-tight text-white sm:text-6xl lg:text-[4.3rem]"
          >
            {site.name}
            <span className="mt-4 block text-gradient">AI Evaluator &amp; Quality Assurance</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="mt-6 max-w-xl text-base leading-8 text-emerald-50/75 sm:text-lg"
          >
            {site.headline}
          </motion.p>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={3}
            className="mt-4 max-w-xl text-sm leading-7 text-emerald-100/75"
          >
            {site.roleLine}
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={4}
            className="mt-9 flex flex-wrap items-center gap-3"
          >
            <a href="#projects" className="btn-primary">
              View Projects
              <span aria-hidden>↗</span>
            </a>
            <a href="/lab" className="btn-ghost">
              Explore Evaluation Lab
            </a>
            <a href={site.resumePdf} download className="btn-ghost">
              Download Résumé
            </a>
            <a href="#contact" className="btn-ghost">
              Contact Me
            </a>
          </motion.div>

          <motion.dl
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={5}
            className="mt-12 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-emerald-300/10 bg-emerald-300/10 sm:grid-cols-4"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="bg-ink-950/80 px-4 py-5">
                <dt className="font-display text-2xl font-semibold text-emerald-300">{stat.value}</dt>
                <dd className="mt-1 text-[11px] leading-4 text-emerald-100/75">{stat.label}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div
          initial={{ opacity: 1, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="relative h-[380px] w-full sm:h-[460px] lg:h-[540px]"
        >
          <div className="absolute inset-4 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="glass relative h-full w-full overflow-hidden rounded-[2rem]">
            <div className="absolute left-5 top-5 z-10 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-glow" />
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-200/75">
                Agent pipeline · 3D
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              className="absolute right-4 top-4 z-10 rounded-full border border-emerald-300/20 bg-ink-950/60 px-3 py-1.5 font-mono text-[10px] text-emerald-200/75 transition-colors hover:border-emerald-300/50"
              aria-pressed={paused}
            >
              {paused ? "Resume motion" : "Pause motion"}
            </button>
            <AgentSceneClient selected={selected} onSelect={setSelected} paused={paused} />
            <div className="absolute inset-x-5 bottom-5 z-10 flex flex-wrap gap-2">
              {agentNodes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item.id)}
                  aria-pressed={selected === item.id}
                  className={`rounded-full border px-3 py-1.5 text-[11px] transition-all ${
                    selected === item.id
                      ? "border-emerald-300/60 bg-emerald-400/20 text-emerald-100"
                      : "border-emerald-300/10 bg-ink-950/50 text-emerald-100/75 hover:text-emerald-100"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pointer-events-none absolute right-5 top-16 z-10 max-w-[170px] text-right">
              <p className="font-display text-sm font-semibold text-white">{node?.label}</p>
              <p className="mt-1 text-[11px] leading-4 text-emerald-100/75">{node?.detail}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
