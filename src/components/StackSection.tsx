"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import SectionHeading from "@/components/SectionHeading";
import { CATEGORIES, TECHS, techsByCategory, type Category, type Tech } from "@/content/tech-stack";

const FOCAL = 420;

function fibonacci(count: number) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const points: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }
  return points;
}

function rotatePoint(p: { x: number; y: number; z: number }, rx: number, ry: number) {
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x1 = p.x * cy - p.z * sy;
  const z1 = p.x * sy + p.z * cy;
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y2 = p.y * cx - z1 * sx;
  const z2 = p.y * sx + z1 * cx;
  return { x: x1, y: y2, z: z2 };
}

type Props = {
  highlighted: Category | null;
  selected: Tech | null;
  onSelect: (tech: Tech) => void;
};

function TechSphere({ highlighted, selected, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({
    rx: -0.15,
    ry: 0.4,
    vx: 0,
    vy: 0.004,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    pointerX: 0,
    pointerY: 0,
    paused: false,
  });
  const [paused, setPaused] = useState(false);
  const highlightRef = useRef<Category | null>(null);
  const selectedRef = useRef<string | null>(null);
  highlightRef.current = highlighted;
  selectedRef.current = selected?.name ?? null;

  const points = useMemo(() => fibonacci(TECHS.length), []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let raf = 0;
    let running = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const loop = () => {
      if (!running) return;
      const s = state.current;
      if (!s.dragging) {
        // inertia decay
        s.ry += s.vy;
        s.rx += s.vx;
        s.vx *= 0.95;
        s.vy *= 0.95;
        // auto rotation
        if (!s.paused && !reduced) {
          s.ry += 0.0025;
          s.rx = -0.15 + Math.sin(Date.now() / 9000) * 0.08;
        }
        // pointer parallax
        s.ry += (s.pointerX * 0.4 - s.ry * 0) * 0;
        s.rx += (s.pointerY * 0.25 - s.rx * 0) * 0;
      }
      const width = el.clientWidth;
      const height = el.clientHeight;
      const radius = Math.max(96, Math.min(width, height) / 2 - 58);

      TECHS.forEach((tech, i) => {
        const node = itemRefs.current[i];
        if (!node) return;
        const projected = rotatePoint(points[i], s.rx, s.ry);
        const perspective = FOCAL / (FOCAL - projected.z * radius);
        const x = projected.x * radius * perspective;
        const y = projected.y * radius * perspective;
        const depth = (projected.z + 1) / 2; // 0 back → 1 front
        const scale = 0.55 + depth * 0.7;
        node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
        node.style.opacity = String(0.55 + depth * 0.45);
        node.style.pointerEvents = depth > 0.5 ? "auto" : "none";
        node.style.zIndex = String(Math.round(depth * 100));
        const dim =
          (highlightRef.current && tech.category !== highlightRef.current) ||
          (selectedRef.current && tech.name !== selectedRef.current);
        node.style.filter = dim ? "brightness(0.35)" : "none";
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const down = (e: PointerEvent) => {
      const s = state.current;
      s.dragging = true;
      s.moved = 0;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const s = state.current;
      const rect = el.getBoundingClientRect();
      s.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      s.pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      if (!s.dragging) return;
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.moved += Math.abs(dx) + Math.abs(dy);
      s.ry += dx * 0.006;
      s.rx += dy * 0.006;
      s.vy = dx * 0.005;
      s.vx = dy * 0.005;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
    };
    const up = () => (state.current.dragging = false);

    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [points]);

  useEffect(() => {
    state.current.paused = paused;
  }, [paused]);

  return (
    <div>
      <div
        ref={containerRef}
        tabIndex={0}
        role="group"
        aria-label="Interactive technology sphere. Drag or use arrow keys to rotate."
        onKeyDown={(e) => {
          const s = state.current;
          if (e.key === "ArrowLeft") s.vy -= 0.02;
          if (e.key === "ArrowRight") s.vy += 0.02;
          if (e.key === "ArrowUp") s.vx -= 0.02;
          if (e.key === "ArrowDown") s.vx += 0.02;
        }}
        className="relative mx-auto h-[400px] w-full max-w-[460px] touch-pan-y select-none sm:h-[460px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/50 rounded-full cursor-grab active:cursor-grabbing"
      >
        <div className="pointer-events-none absolute inset-8 rounded-full border border-emerald-200/[0.06]" aria-hidden />
        <div className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.06),transparent_60%)]" aria-hidden />
        {TECHS.map((tech, i) => (
          <button
            key={tech.name}
            ref={(node) => {
              itemRefs.current[i] = node;
            }}
            type="button"
            onClick={() => {
              if (state.current.moved < 6) onSelect(tech);
            }}
            className="absolute left-1/2 top-1/2 whitespace-nowrap font-mono text-[10px] font-medium text-emerald-50/90 will-change-transform hover:!opacity-100 hover:text-emerald-100 sm:text-xs"
            style={{ marginLeft: -30, marginTop: -8 }}
          >
            {tech.name}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-center gap-4 font-mono text-[10px] text-white/60">
        <span>drag to rotate</span>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="rounded-full border border-white/10 px-2.5 py-1 hover:border-emerald-200/40 hover:text-white/70"
        >
          {paused ? "resume rotation" : "pause rotation"}
        </button>
      </div>
    </div>
  );
}

export default function StackSection() {
  const grouped = useMemo(() => techsByCategory(), []);
  const [highlighted, setHighlighted] = useState<Category | null>(null);
  const [selected, setSelected] = useState<Tech | null>(null);

  return (
    <section id="stack" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="Stack"
        title="Tools I work with."
        description="Only technologies backed by my résumé or project source. Drag the sphere to explore."
      />

      <div className="mt-12 grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
        <div>
          <TechSphere highlighted={highlighted} selected={selected} onSelect={setSelected} />

          {selected && (
            <div className="glass-soft mt-6 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-200/75">
                    {selected.category}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-white">{selected.name}</h3>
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
          {CATEGORIES.map((category) => (
            <div
              key={category}
              onMouseEnter={() => setHighlighted(category)}
              onMouseLeave={() => setHighlighted(null)}
              className="grid gap-2 py-4 sm:grid-cols-[160px_1fr] sm:items-baseline"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">{category}</p>
              <p className="text-sm leading-7 text-white/75">
                {grouped[category].map((tech, i) => (
                  <span key={tech.name}>
                    {i > 0 && <span className="mx-1.5 text-white/25">·</span>}
                    <button
                      type="button"
                      onClick={() => setSelected(tech)}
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
          ))}
        </div>
      </div>
    </section>
  );
}
