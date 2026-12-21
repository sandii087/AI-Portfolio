"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { portfolio, type Project } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";
import ArchitectureDiagram from "@/components/ArchitectureDiagram";
import { onPortfolioAction } from "@/lib/portfolio-controller";

const screenshots: Record<string, string> = {
  "physiomotion-ai": "/projects/physiomotion-overview.webp",
  "devhub-ai": "/projects/devhub-login.webp",
};

function ProjectCard({
  project,
  index,
  highlighted,
  onManualInteraction,
}: {
  project: Project;
  index: number;
  highlighted: boolean;
  onManualInteraction: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState<React.CSSProperties>({});

  function onMove(event: React.PointerEvent<HTMLElement>) {
    const el = ref.current;
    if (!el || event.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      transform: `perspective(1000px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-4px)`,
      transition: "transform 120ms ease-out",
    });
  }

  function onLeave() {
    setTilt({ transform: "perspective(1000px) rotateX(0) rotateY(0)", transition: "transform 500ms ease" });
  }

  return (
    <article
      ref={ref}
      id={`project-card-${project.slug}`}
      data-project-card={project.slug}
      data-ai-highlighted={String(highlighted)}
      onPointerDown={onManualInteraction}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={tilt}
      className={`glass flex h-full flex-col overflow-hidden rounded-3xl will-change-transform transition-shadow ${
        highlighted ? "ring-2 ring-emerald-300/70 shadow-[0_0_44px_rgba(52,211,153,0.2)]" : ""
      }`}
    >
      <div className="relative h-52 border-b border-white/[0.07] bg-[#0b0f10]">
        {screenshots[project.slug] ? (
          <Image
            src={screenshots[project.slug]}
            alt={
              project.slug === "physiomotion-ai"
                ? "PhysioMotion AI signed-in movement library"
                : "DevHub AI sign-in screen"
            }
            fill
            sizes="(max-width: 1024px) 100vw, 33vw"
            className="object-cover object-top opacity-90"
          />
        ) : (
          <div className="flex h-full flex-col justify-center gap-2 p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-200/75">
              Sample command trace · no Mac commands executed
            </p>
            <div className="rounded-xl border border-white/10 bg-[#080c0d]/80 p-3 font-mono text-[11px] leading-6 text-white/70">
              <p><span className="text-emerald-200">›</span> Open Finder</p>
              <p><span className="text-emerald-200">›</span> parsed: open-app(name=Finder)</p>
              <p><span className="text-emerald-200">›</span> allowlist: approved</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="min-h-[74px]">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/75">
            0{index + 1} · {project.status}
          </p>
          <h3 className="mt-2 font-display text-xl font-semibold text-white">{project.title}</h3>
          <p className="mt-1 text-xs text-white/60">{project.subtitle}</p>
        </div>

        <p className="mt-4 text-sm leading-7 text-white/65">{project.problem}</p>

        <ArchitectureDiagram slug={project.slug} compact />

        <div className="mt-5 flex flex-wrap gap-2">
          {project.tools.map((tool) => (
            <span key={tool} className="tag !text-[10px]">
              {tool}
            </span>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-6">
          <a
            href={project.caseStudy}
            className="inline-flex text-sm font-semibold text-emerald-200 underline-offset-4 hover:underline"
          >
            Case study →
          </a>
          {"launch" in project && project.launch && (
            <a
              href={project.launch}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline"
            >
              Launch app ↗
            </a>
          )}
          {"demo" in project && project.demo && project.slug !== "devhub-ai" && (
            <a
              href={project.demo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex text-sm font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline"
            >
              Live app ↗
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  const [highlighted, setHighlighted] = useState<string | null>(null);

  useEffect(() => {
    return onPortfolioAction((action) => {
      if (action.type === "highlight_project") {
        setHighlighted(action.project);
        document.getElementById(`project-card-${action.project}`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      } else if (action.type === "reset_3d_view") {
        setHighlighted(null);
      }
    });
  }, []);

  return (
    <section id="projects" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="03 // projects"
        title="Three projects, each with a quality question"
        description="Independent work, presented separately from contract evaluation assignments."
      />
      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {portfolio.projects.map((project, index) => (
          <ProjectCard
            key={project.slug}
            project={project}
            index={index}
            highlighted={highlighted === project.slug}
            onManualInteraction={() => setHighlighted(null)}
          />
        ))}
      </div>
    </section>
  );
}
