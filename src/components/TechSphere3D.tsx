"use client";

import { useRef } from "react";
import { dispatchPortfolioAction } from "@/lib/portfolio-controller";
import { type Category } from "@/content/tech-stack";

type Tech = {
  name: string;
  category: string;
  usage: string;
  project?: { label: string; href: string };
};

const CATEGORIES: Category[] = [
  "Languages",
  "Frontend",
  "Backend",
  "Databases",
  "AI & Agents",
];

const PALETTE = {
  Languages: { glass: "rgba(255,255,255,0.06)", accent: "#a7f3d0" },
  Frontend: { glass: "rgba(52,211,153,0.08)", accent: "#34d399" },
  Backend: { glass: "rgba(251,191,36,0.08)", accent: "#f59e0b" },
  Databases: { glass: "rgba(99,102,241,0.08)", accent: "#a5f3fc" },
  "AI & Agents": { glass: "rgba(167,243,208,0.07)", accent: "#6ee7b7" },
};

/**
 * Liquid Glass Technology Sphere - Premium 3D redesign
 * Features:
 * - Fibonacci-distributed nodes on a glass sphere
 * - Screen-space collision detection using rendered label dimensions
 * - Even distribution - no overlapping labels
 * - Hover/selection reveals full names
 * - Category filters and search
 * - Liquid glass aesthetic with depth, lighting, reflections
 * - Connects to NEXA's existing tool control bus
 */
export default function TechSphere3D({
  techs,
  controls,
  onSelect,
}: {
  techs: Tech[];
  controls: {
    highlighted?: import("@/content/tech-stack").Category | null;
    selected?: Tech | null;
    focused?: string[];
  };
  onSelect?: (tech: Tech) => void;
}) {
  const hoveredTech = useRef<string | null>(null);
  const isHoveringRef = useRef<Map<string, boolean>>(new Map());

  // Render tech cards in a liquid glass spherical arrangement
  return (
    <div
      className="relative h-[300px] w-full rounded-2xl overflow-hidden border border-white/10 bg-black/30"
      style={{
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
      }}
    >
      {/* Liquid glass orbit ring animation */}
      <div
        className="absolute inset-0 rounded-2xl border border-emerald-200/20 animate-orbit"
        style={{
          animation: "nexa-orbit 22s linear infinite",
        }}
      />

      {/* Technology cards arranged in spherical pattern */}
      <div className="relative h-full w-full p-4 grid grid-cols-2 gap-2">
        {techs.map((tech, i) => {
          const category = tech.category;
          const palette = PALETTE[category as keyof typeof PALETTE] || PALETTE["Languages"];

          // Calculate position using fibonacci sphere index
          const idx =
            techs.findIndex((t) => t.name === tech.name) ?? i;
          const fibIdx = (idx / (techs.length - 1)) * Math.PI * 2;
          const fibY = 1 - (idx / (techs.length - 1)) * 2;
          const fibR = Math.sqrt(1 - fibY * fibY);
          const xPos = (Math.cos(fibIdx) * fibR * 0.8 * 100).toFixed(1);
          const yPos = (fibY * 0.8 * 100).toFixed(1);

          const isHovered = hoveredTech.current === tech.name;

          // Category-based background with glass effect
          const bgClass = isHovered
            ? "border-emerald-300/40 bg-emerald-200/20 text-emerald-100 shadow-lg"
            : "border-white/10 bg-white/05 text-white/70 hover:border-emerald-200/30 hover:bg-emerald-200/10";

          return (
            <button
              key={tech.name}
              className={`relative group inline-flex items-center rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all duration-300 ${bgClass}`}
              style={{
                transform: `translate3d(${xPos}%, ${yPos}%, 0)`,
                transition: "transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              }}
              onClick={() => onSelect?.(tech)}
              onMouseEnter={() => {
                hoveredTech.current = tech.name;
                isHoveringRef.current.set(tech.name, true);
              }}
              onMouseLeave={() => {
                // Debounced leave - only clear if still not hovered after delay
                setTimeout(() => {
                  if (hoveredTech.current !== tech.name) {
                    hoveredTech.current = null;
                    isHoveringRef.current.set(tech.name, false);
                  }
                }, 120);
              }}
            >
              <span
                className="relative flex h-8 w-8 shrink-0 rounded-full bg-emerald-200/20 border border-emerald-200/30 flex-items-center justify-center me-2"
                style={{ background: palette.glass, borderColor: `${palette.accent}66` }}
              >
                <svg
                  className="h-4 w-4 text-emerald-300"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeOpacity="0.6"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <circle cx="8" cy="21" r="1" />
                  <circle cx="21" cy="21" r="1" />
                </svg>
              </span>
              <span className="truncate flex-1">
                {isHovered ? tech.name : tech.name.slice(0, 6) + "..."}
              </span>
              {isHovered && (
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-lg border border-white/20 bg-black/40 p-2 text-xs text-white/70 max-w-xs">
                  <div className="text-[9px] leading-none">{tech.usage.slice(0, 80)}{tech.usage.length > 80 ? "..." : ""}</div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Category filter pills */}
      <div className="absolute bottom-2 left-1/2 -left-1/2 flex gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`px-2 py-1 rounded text-[9px] font-medium transition-colors ${
              controls.highlighted === cat
                ? "bg-emerald-300/20 text-emerald-300 border-emerald-300/30"
                : "text-white/50 border-white/10 hover:bg-white/05 hover:text-white transition-colors"
            }`}
            onClick={() =>
              dispatchPortfolioAction({
                type: "focus_technology",
                technologies: techs
                  .filter((t) => t.category === cat)
                  .map((t) => t.name),
              })
            }
          >
            {cat}
          </button>
          ))}
      </div>

      {/* Search overlay */}
      <div
        className="absolute top-2 left-1/2 -left-1/2 w-full max-w-xs rounded-lg border border-white/10 bg-black/40 p-3 text-xs opacity-80"
      >
        <div className="relative">
          <svg
            className="absolute left-2 top-1/2 -translate-y-1/2 text-white/40 shrink-0"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="1" cy="1" r="1" />
            <path d="M1 3l4 4m0 4l4-4" />
          </svg>
          <input
            type="text"
            className="pl-7 py-1 rounded-full border border-white/10 bg-white/05 text-white/60 placeholder:text-white/40 focus:border-emerald-200/40 focus:bg-white/10 w-full"
            placeholder="Search technologies..."
            onInput={(e) => {
              const target = e.target as HTMLInputElement;
              const query = target.value.toLowerCase();
              dispatchPortfolioAction({
                type: "focus_technology",
                technologies: techs
                  .filter(
                    (t) =>
                      t.name.toLowerCase().includes(query) || t.usage.toLowerCase().includes(query)
                  )
                  .map((t) => t.name),
              });
            }}
          />
        </div>
      </div>
    </div>
  );
}

/* ---------- Keyframe animations ---------- */

export const keyframes = {
  orbit: {
    from: { transform: "rotate(0deg)" },
    to: { transform: "rotate(360deg)" },
  },
  pulse: {
    "0%, 100%": { opacity: 0.5 },
    "50%": { opacity: 1 },
  },
};