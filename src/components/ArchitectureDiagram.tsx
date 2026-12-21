"use client";

import { useState } from "react";

type Layer = {
  id: string;
  label: string;
  tech: string;
  detail: string;
};

const DIAGRAMS: Record<string, { title: string; layers: Layer[]; note: string }> = {
  "sandy-mac-ai-assistant": {
    title: "Sandy Mac AI Assistant architecture",
    note: "Conceptual architecture from the verified project description. Parser tests cover text parsing and boundaries only — not real macOS UI behaviour.",
    layers: [
      {
        id: "renderer",
        label: "Menu-bar renderer",
        tech: "Electron 45 · JavaScript",
        detail: "Isolated renderer with contextIsolation, sandbox and a frozen contextBridge API; no nodeIntegration.",
      },
      {
        id: "parser",
        label: "Typed command parser",
        tech: "Parser · 5-step cap",
        detail: "Turns a natural-language request into single- or multi-step typed plans; five parser tests pass locally.",
      },
      {
        id: "guard",
        label: "Allowlist boundary",
        tech: "execFile · argument arrays",
        detail: "Only fixed macOS binaries from an allowlist can run, invoked with argument arrays and never through a shell.",
      },
      {
        id: "adapters",
        label: "Optional AI adapters",
        tech: "Rival / Inworld HTTP",
        detail: "Adapters are gated behind user-supplied credentials and are not claimed as verified end to end.",
      },
    ],
  },
  "physiomotion-ai": {
    title: "PhysioMotion AI architecture",
    note: "Conceptual architecture from the verified project description. Movement content is draft and not clinically reviewed.",
    layers: [
      {
        id: "app",
        label: "Next.js learning app",
        tech: "Next.js App Router · React · TypeScript",
        detail: "Study planner, draft movement library, flashcards and progress tracking around the anatomy viewer.",
      },
      {
        id: "viewer",
        label: "3D anatomy viewer",
        tech: "Three.js / React Three Fiber",
        detail: "Renders 151 licensed anatomy structures (CC BY-SA 4.0) from a licensed GLB model.",
      },
      {
        id: "protocol",
        label: "Validated viewer tools",
        tech: "16 allowlisted actions",
        detail: "Viewer-tool requests are validated against enums, structure IDs, joint IDs, motion slugs and bounded numeric ranges.",
      },
      {
        id: "data",
        label: "Auth and persistence",
        tech: "Supabase Auth · RLS",
        detail: "Row-level-security-scoped persistence; payment features remain disabled test-mode scaffolding.",
      },
    ],
  },
  "devhub-ai": {
    title: "DevHub AI architecture",
    note: "Conceptual architecture from the verified project description. DevHub lives in the devhub/ folder of the public repository.",
    layers: [
      {
        id: "frontend",
        label: "React workspace",
        tech: "React 18 · TypeScript · Vite",
        detail: "Organizations, roles, private projects and grants, versioned tasks, discussions and replies.",
      },
      {
        id: "backend",
        label: "FastAPI service",
        tech: "FastAPI · SQLAlchemy 2.0 · Alembic",
        detail: "OIDC sessions with Authlib/PyJWT, role-scoped API endpoints and signed GitHub webhook metadata sync.",
      },
      {
        id: "drafting",
        label: "Bounded AI drafting",
        tech: "Responses API · opt-in",
        detail: "AI drafting is opt-in with store=false, no tools, bounded output and database quotas. No RAG or autonomous agents claimed.",
      },
      {
        id: "database",
        label: "PostgreSQL store",
        tech: "PostgreSQL · pytest · Playwright",
        detail: "Relational persistence with migrations; the public deployment at devhub-ai-z6gw.onrender.com was verified reachable.",
      },
    ],
  },
};

export default function ArchitectureDiagram({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const config = DIAGRAMS[slug];
  const [activeId, setActiveId] = useState(config?.layers[0]?.id ?? "");
  if (!config) return null;
  const active = config.layers.find((layer) => layer.id === activeId) ?? config.layers[0];

  return (
    <figure
      aria-label={config.title}
      className={compact ? "mt-3 rounded-xl border border-white/[0.07] bg-black/20 p-3" : "mt-6 rounded-2xl border border-white/[0.07] bg-black/20 p-4 sm:p-5"}
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/75">
        Interactive architecture diagram
      </p>
      <div className={compact ? "mt-3 grid gap-1.5 sm:grid-cols-2" : "mt-4 grid gap-2 sm:grid-cols-4"}>
        {config.layers.map((layer, index) => (
          <button
            key={layer.id}
            type="button"
            onClick={() => setActiveId(layer.id)}
            aria-pressed={active.id === layer.id}
            className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
              active.id === layer.id
                ? "border-emerald-300/50 bg-emerald-300/[0.1]"
                : "border-white/10 bg-white/[0.02] hover:border-emerald-300/30"
            }`}
          >
            <span className="block font-mono text-[9px] text-emerald-200/60">
              {String(index + 1).padStart(2, "0")} {index < config.layers.length - 1 ? "→" : ""}
            </span>
            <span className="mt-0.5 block text-xs font-semibold text-white">{layer.label}</span>
            {!compact && <span className="mt-1 block font-mono text-[9px] leading-4 text-white/50">{layer.tech}</span>}
          </button>
        ))}
      </div>
      <figcaption className={compact ? "mt-2.5 text-[11px] leading-5 text-white/65" : "mt-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-xs leading-6 text-white/70"}>
        <span className="font-semibold text-emerald-100">{active.label}:</span> {active.detail}
        {!compact && (
          <span className="mt-2 block font-mono text-[10px] leading-5 text-white/40">{config.note}</span>
        )}
      </figcaption>
    </figure>
  );
}
