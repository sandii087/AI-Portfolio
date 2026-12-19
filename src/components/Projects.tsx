"use client";

import Image from "next/image";
import { useState } from "react";
import { motion } from "framer-motion";
import { portfolio } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";

function SandyPreview() {
  const [outcome, setOutcome] = useState<"confirmed" | "timed-out">("timed-out");
  return (
    <div className="flex h-full flex-col justify-center gap-2 p-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-200/75">
        Sample command trace · no Mac commands executed
      </p>
      <div className="rounded-xl border border-white/10 bg-[#080c0d]/80 p-3 font-mono text-[11px] leading-6 text-white/70">
        <p><span className="text-emerald-200">›</span> Open Finder</p>
        <p><span className="text-emerald-200">›</span> parsed: open-app(name=Finder)</p>
        <p><span className="text-emerald-200">›</span> allowlist: approved</p>
        <p className={outcome === "confirmed" ? "text-emerald-200" : "text-amber-200"}>
          <span>›</span> result: {outcome === "confirmed" ? "launched" : "timed out"}
        </p>
      </div>
      <div className="flex gap-2">
        {(["confirmed", "timed-out"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setOutcome(value)}
            aria-pressed={outcome === value}
            className={`rounded-full border px-3 py-1.5 text-[10px] ${
              outcome === value
                ? "border-emerald-200/50 bg-emerald-200/15 text-white"
                : "border-white/15 text-white/70"
            }`}
          >
            {value === "confirmed" ? "Confirmed result" : "Timed-out result"}
          </button>
        ))}
      </div>
      <p className="text-[10px] leading-4 text-white/70">
        Parser tests check text handling only; real device and permission behaviour is untested here.
      </p>
    </div>
  );
}

const screenshots: Record<string, string> = {
  "physiomotion-ai": "/projects/physiomotion-overview.webp",
  "devhub-ai": "/projects/devhub-login.webp",
};

export default function Projects() {
  return (
    <section id="projects" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="Featured projects"
        title="Three projects, each with a quality question"
        description="Independent work, presented separately from contract evaluation assignments."
      />

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {portfolio.projects.map((project, index) => (
          <motion.article
            key={project.slug}
            initial={{ opacity: 1, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: index * 0.06 }}
            className="glass card-tilt flex h-full flex-col overflow-hidden rounded-3xl"
          >
            <div className="relative h-56 border-b border-white/[0.07] bg-[#0b0f10]">
              {project.slug === "sandy-mac-ai-assistant" ? (
                <SandyPreview />
              ) : (
                <Image
                  src={screenshots[project.slug]}
                  alt={
                    project.slug === "physiomotion-ai"
                      ? "PhysioMotion AI signed-in movement library"
                      : "DevHub AI sign-in screen"
                  }
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover object-top opacity-90"
                />
              )}
            </div>

            <div className="flex flex-1 flex-col p-6">
              <div className="min-h-[74px]">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/75">
                  0{index + 1} · {project.status}
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">{project.title}</h3>
                <p className="mt-1 text-xs text-white/70">{project.subtitle}</p>
              </div>

              <p className="mt-5 text-sm leading-7 text-white/70">{project.problem}</p>
              <p className="mt-3 text-sm leading-7 text-white/70">{project.solution}</p>

              <div className="mt-5 flex flex-wrap gap-2">
                {project.tools.map((tool) => (
                  <span key={tool} className="tag !text-[10px]">
                    {tool}
                  </span>
                ))}
              </div>

              <div className="mt-5 border-t border-white/[0.07] pt-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-200/75">
                  Quality check
                </p>
                <p className="mt-2 text-xs leading-6 text-white/70">{project.qualityCheck}</p>
              </div>

              <div className="mt-auto flex flex-wrap items-center gap-4 pt-6">
                <a
                  href={project.caseStudy}
                  className="inline-flex text-sm font-semibold text-emerald-200 underline-offset-4 hover:underline"
                >
                  Read the case study →
                </a>
                {"launch" in project && project.launch && (
                  <a
                    href={project.launch}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary !px-4 !py-2"
                  >
                    Launch Application ↗
                  </a>
                )}
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
