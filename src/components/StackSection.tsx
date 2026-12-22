"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SectionHeading from "@/components/SectionHeading";
import TechSphere, { CATEGORY_ACCENTS } from "@/components/TechSphere";
import TechIcon from "@/components/TechIcon";
import {
  CATEGORIES,
  TECHS,
  techsByCategory,
  type Category,
  type Tech,
} from "@/content/tech-stack";
import type { SphereDirection } from "@/lib/actions";
import { onPortfolioAction } from "@/lib/portfolio-controller";

type RotationCommand = {
  id: number;
  direction: SphereDirection;
  speed: number;
};

export default function StackSection() {
  const grouped = useMemo(() => techsByCategory(), []);
  const [highlighted, setHighlighted] = useState<Category | null>(null);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [selected, setSelected] = useState<Tech | null>(null);
  const [focused, setFocused] = useState<string[]>([]);
  const [rotationCommand, setRotationCommand] = useState<RotationCommand | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [paused, setPaused] = useState(false);
  const commandIdRef = useRef(0);

  useEffect(() => {
    return onPortfolioAction((action) => {
      if (action.type === "focus_technology") {
        setFocused(action.technologies);
        setActiveCategory(null);
        const first = TECHS.find((tech) => action.technologies.includes(tech.name));
        if (first) setSelected(first);
      } else if (action.type === "rotate_technology_sphere") {
        commandIdRef.current += 1;
        setRotationCommand({
          id: commandIdRef.current,
          direction: action.direction,
          speed: action.speed,
        });
      } else if (action.type === "reset_3d_view") {
        setFocused([]);
        setSelected(null);
        setHighlighted(null);
        setActiveCategory(null);
        setRotationCommand(null);
        setPaused(false);
        setResetSignal((value) => value + 1);
      } else if (action.type === "control_3d_scene" && action.target === "sphere") {
        if (action.command === "pause") setPaused(true);
        if (action.command === "resume") setPaused(false);
      }
    });
  }, []);

  // Manual input always wins over AI-driven rotation and filtering.
  const handleManualInteraction = useCallback(() => {
    setFocused([]);
    setRotationCommand(null);
    setActiveCategory(null);
  }, []);

  const selectCategory = (category: Category) => {
    setSelected(null);
    setFocused([]);
    setRotationCommand(null);
    setActiveCategory((current) => (current === category ? null : category));
  };

  return (
    <section id="stack" className="container-wide scroll-mt-28 overflow-x-clip py-20 sm:py-28">
      <SectionHeading
        eyebrow="Stack"
        title="Tools I work with."
        description="Only technologies backed by my résumé or project source. Rotate the globe or pick a category to explore."
      />

      <div className="mt-12 grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
        <div>
          <TechSphere
            activeCategory={activeCategory}
            highlighted={highlighted}
            selected={selected}
            focused={focused}
            rotationCommand={rotationCommand}
            resetSignal={resetSignal}
            paused={paused}
            onPausedChange={setPaused}
            onSelect={setSelected}
            onManualInteraction={handleManualInteraction}
            onCategoryChange={setActiveCategory}
          />

          {selected && (
            <div className="glass-soft mt-6 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04]"
                    style={{ color: CATEGORY_ACCENTS[selected.category] }}
                  >
                    <TechIcon name={selected.name} className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/75">
                      {selected.category}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-white">
                      {selected.name}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close technology details"
                  className="rounded-full border border-white/15 px-2 py-0.5 text-xs text-white/60 hover:text-white"
                >
                  ×
                </button>
              </div>
              <p className="mt-3 text-sm leading-7 text-white/70">{selected.usage}</p>
              {selected.project && (
                <a
                  href={selected.project.href}
                  className="mt-3 inline-block text-xs font-semibold text-emerald-200 underline-offset-4 hover:underline"
                >
                  {selected.project.label} →
                </a>
              )}
            </div>
          )}
        </div>

        <div className="divide-y divide-white/[0.08]">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <div
                key={category}
                onMouseEnter={() => setHighlighted(category)}
                onMouseLeave={() => setHighlighted(null)}
                className="grid gap-2 py-4 sm:grid-cols-[168px_1fr] sm:items-baseline"
              >
                <button
                  type="button"
                  onClick={() => selectCategory(category)}
                  aria-pressed={isActive}
                  title={`Filter the globe to ${category}`}
                  className={`flex items-center gap-2 self-start rounded-full border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                    isActive
                      ? "border-emerald-200/45 bg-emerald-200/[0.08] text-emerald-100"
                      : "border-transparent text-white/60 hover:border-white/15 hover:text-white/85"
                  }`}
                >
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      background: CATEGORY_ACCENTS[category],
                      boxShadow: `0 0 8px ${CATEGORY_ACCENTS[category]}`,
                    }}
                  />
                  {category}
                </button>
                <p className="text-sm leading-7 text-white/75">
                  {grouped[category].map((tech, i) => (
                    <span key={tech.name}>
                      {i > 0 && <span className="mx-1.5 text-white/25">·</span>}
                      <button
                        type="button"
                        onClick={() => {
                          setFocused([]);
                          setSelected(tech);
                        }}
                        className={
                          "underline-offset-4 hover:text-emerald-100 hover:underline " +
                          (selected?.name === tech.name ? "text-emerald-200" : "")
                        }
                      >
                        {tech.name}
                      </button>
                    </span>
                  ))}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
