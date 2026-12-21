"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import SectionHeading from "@/components/SectionHeading";
import { CATEGORIES, TECHS, techsByCategory, type Category, type Tech } from "@/content/tech-stack";
import type { SphereDirection } from "@/lib/actions";
import { onPortfolioAction } from "@/lib/portfolio-controller";

const FOCAL = 560;
const LABEL_GAP = 4;
const PITCH_LIMIT = 1.05;

const ACCENTS: Record<Category, { hex: string; rgb: string }> = {
  Languages: { hex: "#a7f3d0", rgb: "167 243 208" },
  Frontend: { hex: "#34d399", rgb: "52 211 153" },
  Backend: { hex: "#fbbf24", rgb: "251 191 36" },
  Databases: { hex: "#67e8f9", rgb: "103 232 249" },
  "AI & Agents": { hex: "#6ee7b7", rgb: "110 231 183" },
  "Developer Tools": { hex: "#94a3b8", rgb: "148 163 184" },
  "Cloud & Deployment": { hex: "#7dd3fc", rgb: "125 211 252" },
  Testing: { hex: "#c4b5fd", rgb: "196 181 253" },
  Design: { hex: "#f472b6", rgb: "244 114 182" },
};

function fibonacci(count: number) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const points: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < count; i++) {
    const y = count > 1 ? 1 - (i / (count - 1)) * 2 : 0;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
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

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

type Rect = { x1: number; y1: number; x2: number; y2: number };

function overlaps(a: Rect, b: Rect): boolean {
  return !(
    a.x2 + LABEL_GAP <= b.x1 ||
    b.x2 + LABEL_GAP <= a.x1 ||
    a.y2 + LABEL_GAP <= b.y1 ||
    b.y2 + LABEL_GAP <= a.y1
  );
}

/**
 * Pull a label centre towards the sphere centre until all four corners of the
 * label box fit inside the given circular limit. Solves the quadratic
 * |t * (x, y)| + (halfWidth, halfHeight) <= limit for t in [0, 1].
 */
function clampInsideCircle(
  x: number,
  y: number,
  halfWidth: number,
  halfHeight: number,
  limit: number
) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (Math.hypot(ax + halfWidth, ay + halfHeight) <= limit) return { x, y };
  const a = x * x + y * y;
  if (a < 1e-6) return { x: 0, y: 0 };
  const b = ax * halfWidth + ay * halfHeight;
  const c = halfWidth * halfWidth + halfHeight * halfHeight - limit * limit;
  const discriminant = Math.max(0, b * b - a * c);
  const t = clamp((-b + Math.sqrt(discriminant)) / a, 0, 1);
  return { x: x * t, y: y * t };
}

type RotationCommand = {
  id: number;
  direction: SphereDirection;
  speed: number;
};

type Props = {
  highlighted: Category | null;
  selected: Tech | null;
  focused: string[];
  rotationCommand: RotationCommand | null;
  resetSignal: number;
  paused: boolean;
  onPausedChange: (paused: boolean) => void;
  onSelect: (tech: Tech) => void;
  onManualInteraction: () => void;
};

function TechSphere({
  highlighted,
  selected,
  focused,
  rotationCommand,
  resetSignal,
  paused,
  onPausedChange,
  onSelect,
  onManualInteraction,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const metricsRef = useRef<{ w: number; h: number }[]>([]);
  const state = useRef({
    rx: -0.16,
    ry: 0.35,
    vx: 0,
    vy: 0,
    spinX: 0,
    spinY: 1,
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    paused: false,
  });
  const highlightRef = useRef<Category | null>(null);
  const selectedRef = useRef<string | null>(null);
  const focusedRef = useRef<string[]>([]);
  const dirtyRef = useRef(true);
  highlightRef.current = highlighted;
  selectedRef.current = selected?.name ?? null;
  focusedRef.current = focused;

  // Any state-driven visual change requests one more render pass.
  useEffect(() => {
    dirtyRef.current = true;
  }, [highlighted, selected, focused, paused, rotationCommand, resetSignal]);

  const points = useMemo(() => fibonacci(TECHS.length), []);

  const resetRotation = useCallback(() => {
    const s = state.current;
    s.rx = -0.16;
    s.ry = 0.35;
    s.vx = 0;
    s.vy = 0;
    s.spinX = 0;
    s.spinY = 1;
    onPausedChange(false);
  }, [onPausedChange]);

  // Measure label boxes once fonts/layout settle so collision checks use real sizes.
  useEffect(() => {
    const measure = () => {
      metricsRef.current = itemRefs.current.map((node) =>
        node ? { w: node.offsetWidth, h: node.offsetHeight } : { w: 72, h: 22 }
      );
    };
    measure();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && containerRef.current) {
      observer = new ResizeObserver(measure);
      observer.observe(containerRef.current);
    }
    document.fonts?.ready.then(measure).catch(() => undefined);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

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
        // Inertia decay after a drag.
        s.ry += s.vy;
        s.rx += s.vx;
        s.vy *= 0.94;
        s.vx *= 0.94;
        if (Math.abs(s.vy) < 0.0004) s.vy = 0;
        if (Math.abs(s.vx) < 0.0004) s.vx = 0;
        // Gentle auto-rotation (scaled by allowlisted AI speed).
        if (!s.paused && !reduced) {
          s.ry += 0.0022 * s.spinY;
          s.rx += Math.sin(Date.now() / 11000) * 0.00014;
          if (s.spinX !== 0) s.rx += 0.0018 * s.spinX;
        }
        s.rx = clamp(s.rx, -PITCH_LIMIT, PITCH_LIMIT);
      }

      const moving =
        s.dragging ||
        Math.abs(s.vx) > 0.0004 ||
        Math.abs(s.vy) > 0.0004 ||
        (!s.paused && !reduced) ||
        s.spinX !== 0;
      if (!moving && !dirtyRef.current) {
        raf = requestAnimationFrame(loop);
        return;
      }
      dirtyRef.current = false;

      const width = el.clientWidth;
      const height = el.clientHeight;
      const limit = Math.max(80, Math.min(width, height) / 2 - 14);
      const radius = Math.max(52, Math.min(width, height) / 2 - 30);
      const metrics = metricsRef.current;

      const items = TECHS.map((tech, i) => {
        const projected = rotatePoint(points[i], s.rx, s.ry);
        const perspective = FOCAL / (FOCAL - projected.z * radius);
        return {
          tech,
          i,
          x: projected.x * radius * perspective,
          y: projected.y * radius * perspective,
          depth: (projected.z + 1) / 2,
        };
      });

      // Front-most (and focused/selected) labels claim space first.
      items.sort((a, b) => {
        const aPriority = a.tech.name === selectedRef.current || focusedRef.current.includes(a.tech.name);
        const bPriority = b.tech.name === selectedRef.current || focusedRef.current.includes(b.tech.name);
        if (aPriority !== bPriority) return aPriority ? -1 : 1;
        return b.depth - a.depth;
      });

      const placed: Rect[] = [];

      for (const item of items) {
        const node = itemRefs.current[item.i];
        if (!node) continue;
        const metric = metrics[item.i] ?? { w: 72, h: 22 };
        const baseScale = 0.74 + item.depth * 0.36;
        let finalX = item.x;
        let finalY = item.y;
        let finalScale = baseScale;
        let visible = false;

        // Try the full size first, then a slightly smaller chip, spiralling
        // around the projected point until the label fits without overlap.
        search: for (const scaleFactor of [1, 0.84]) {
          const scale = baseScale * scaleFactor;
          const halfWidth = (metric.w * scale) / 2;
          const halfHeight = (metric.h * scale) / 2;
          const base = clampInsideCircle(item.x, item.y, halfWidth, halfHeight, limit);
          const radial = Math.hypot(base.x, base.y) || 1;
          const ux = base.x / radial;
          const uy = base.y / radial;
          const step = Math.max(10, halfHeight * 2);
          const offsets: [number, number][] = [[0, 0]];
          for (let ring = 1; ring <= 4; ring++) {
            const r = step * ring;
            offsets.push(
              [-ux * r, -uy * r],
              [-uy * r, ux * r],
              [uy * r, -ux * r],
              [0, -r],
              [0, r],
              [-r, 0],
              [r, 0]
            );
          }
          for (const [dx, dy] of offsets) {
            const x = base.x + dx;
            const y = base.y + dy;
            if (Math.hypot(Math.abs(x) + halfWidth, Math.abs(y) + halfHeight) > limit) continue;
            const rect: Rect = {
              x1: x - halfWidth,
              y1: y - halfHeight,
              x2: x + halfWidth,
              y2: y + halfHeight,
            };
            if (!placed.some((other) => overlaps(other, rect))) {
              placed.push(rect);
              finalX = x;
              finalY = y;
              finalScale = scale;
              visible = true;
              break search;
            }
          }
        }

        const isDimmed =
          (highlightRef.current !== null && item.tech.category !== highlightRef.current) ||
          (focusedRef.current.length > 0
            ? !focusedRef.current.includes(item.tech.name)
            : selectedRef.current !== null && item.tech.name !== selectedRef.current);
        const depthOpacity = 0.34 + item.depth * 0.66;
        const opacity = visible ? (isDimmed ? depthOpacity * 0.34 : depthOpacity) : 0;

        node.style.transform = `translate3d(${finalX.toFixed(2)}px, ${finalY.toFixed(2)}px, 0) translate(-50%, -50%) scale(${finalScale.toFixed(3)})`;
        node.style.opacity = opacity.toFixed(3);
        node.style.zIndex = String(10 + Math.round(item.depth * 80));
        node.style.pointerEvents = visible && item.depth > 0.45 ? "auto" : "none";
        node.tabIndex = visible && item.depth > 0.45 ? 0 : -1;
      }

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const s = state.current;
      s.dragging = true;
      s.moved = 0;
      s.lastX = e.clientX;
      s.lastY = e.clientY;
      dirtyRef.current = true;
      // Manual interaction overrides any AI rotation/focus/pause command.
      s.spinX = 0;
      s.spinY = 1;
      onManualInteraction();
      onPausedChange(false);
      const target = e.target as Element | null;
      try {
        target?.setPointerCapture?.(e.pointerId);
      } catch {
        /* capture is best-effort */
      }
    };
    const move = (e: PointerEvent) => {
      const s = state.current;
      if (!s.dragging) return;
      const dx = e.clientX - s.lastX;
      const dy = e.clientY - s.lastY;
      s.moved += Math.abs(dx) + Math.abs(dy);
      s.ry += dx * 0.006;
      s.rx = clamp(s.rx + dy * 0.006, -PITCH_LIMIT, PITCH_LIMIT);
      s.vy = clamp(dx * 0.0032, -0.09, 0.09);
      s.vx = clamp(dy * 0.0032, -0.09, 0.09);
      s.lastX = e.clientX;
      s.lastY = e.clientY;
    };
    const up = () => {
      state.current.dragging = false;
    };

    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [points, onManualInteraction, onPausedChange]);

  useEffect(() => {
    state.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    if (!rotationCommand) return;
    const s = state.current;
    s.spinX =
      rotationCommand.direction === "up"
        ? -rotationCommand.speed
        : rotationCommand.direction === "down"
          ? rotationCommand.speed
          : 0;
    if (rotationCommand.direction === "left") s.spinY = -rotationCommand.speed;
    else if (rotationCommand.direction === "right") s.spinY = rotationCommand.speed;
    onPausedChange(false);
  }, [rotationCommand, onPausedChange]);

  useEffect(() => {
    if (resetSignal === 0) return;
    resetRotation();
  }, [resetSignal, resetRotation]);

  return (
    <div>
      <div
        ref={containerRef}
        tabIndex={0}
        role="group"
        aria-label="Interactive technology sphere. Drag or use arrow keys to rotate."
        data-focused={focused.join(",")}
        data-ai-rotation={rotationCommand ? `${rotationCommand.direction}:${rotationCommand.speed}` : "none"}
        onKeyDown={(e) => {
          const s = state.current;
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
            e.preventDefault();
            // Keyboard control is manual input and overrides AI rotation/pause state.
            s.spinX = 0;
            s.spinY = 1;
            onManualInteraction();
            onPausedChange(false);
          }
          if (e.key === "ArrowLeft") s.vy -= 0.02;
          if (e.key === "ArrowRight") s.vy += 0.02;
          if (e.key === "ArrowUp") s.vx -= 0.02;
          if (e.key === "ArrowDown") s.vx += 0.02;
        }}
        className="relative mx-auto h-[380px] w-full max-w-[460px] cursor-grab touch-pan-y select-none overflow-hidden rounded-full active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/50 sm:h-[460px]"
      >
        {/* Sphere body: layered lighting, fresnel rim and soft ambient glow. */}
        <div aria-hidden className="tech-sphere pointer-events-none absolute inset-[2%] rounded-full" />
        <div aria-hidden className="pointer-events-none absolute inset-[2%] rounded-full border border-emerald-200/[0.08]" />
        <div
          aria-hidden
          className="pointer-events-none absolute left-[15%] top-[9%] h-[24%] w-[33%] rounded-full bg-white/[0.09] blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-[12%] right-[18%] h-[18%] w-[24%] rounded-full bg-emerald-300/[0.08] blur-2xl"
        />
        <svg
          aria-hidden
          viewBox="0 0 200 200"
          className="pointer-events-none absolute inset-[2%] h-[96%] w-[96%]"
        >
          <defs>
            <linearGradient
              id="tech-sphere-rim"
              x1="10"
              y1="10"
              x2="190"
              y2="190"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#a7f3d0" stopOpacity="0.5" />
              <stop offset="0.45" stopColor="#34d399" stopOpacity="0.12" />
              <stop offset="1" stopColor="#67e8f9" stopOpacity="0.35" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="99" fill="none" stroke="url(#tech-sphere-rim)" strokeWidth="0.5" />
          <ellipse
            cx="100"
            cy="100"
            rx="99"
            ry="26"
            fill="none"
            stroke="#a7f3d0"
            strokeOpacity="0.06"
            strokeWidth="0.4"
            transform="rotate(-16 100 100)"
          />
          <ellipse
            cx="100"
            cy="100"
            rx="26"
            ry="99"
            fill="none"
            stroke="#67e8f9"
            strokeOpacity="0.05"
            strokeWidth="0.4"
            transform="rotate(-16 100 100)"
          />
        </svg>

        {TECHS.map((tech, i) => {
          const accent = ACCENTS[tech.category];
          return (
            <button
              key={tech.name}
              ref={(node) => {
                itemRefs.current[i] = node;
              }}
              type="button"
              title={`${tech.name} · ${tech.category}`}
              onClick={() => {
                if (state.current.moved < 6) onSelect(tech);
              }}
              className={`tech-chip absolute left-1/2 top-1/2 flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[5px] font-mono text-[10px] font-medium text-emerald-50/95 will-change-transform hover:text-white sm:text-[11px] ${
                selected?.name === tech.name ? "ring-1 ring-emerald-200/60" : ""
              }`}
              style={{ "--chip-accent": accent.rgb } as CSSProperties}
            >
              <span
                aria-hidden
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: accent.hex, boxShadow: `0 0 8px ${accent.hex}` }}
              />
              <span>{tech.name}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-mono text-[10px] text-white/60">
        <span>drag to rotate</span>
        <button
          type="button"
          onClick={() => {
            state.current.spinX = 0;
            state.current.spinY = 1;
            onManualInteraction();
            onPausedChange(!paused);
          }}
          aria-pressed={paused}
          className="rounded-full border border-white/10 px-2.5 py-1 hover:border-emerald-200/40 hover:text-white/70"
        >
          {paused ? "resume rotation" : "pause rotation"}
        </button>
        <button
          type="button"
          onClick={resetRotation}
          className="rounded-full border border-white/10 px-2.5 py-1 hover:border-emerald-200/40 hover:text-white/70"
        >
          reset view
        </button>
      </div>
    </div>
  );
}

export default function StackSection() {
  const grouped = useMemo(() => techsByCategory(), []);
  const [highlighted, setHighlighted] = useState<Category | null>(null);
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
        setRotationCommand(null);
        setPaused(false);
        setResetSignal((value) => value + 1);
      } else if (action.type === "control_3d_scene" && action.target === "sphere") {
        if (action.command === "pause") setPaused(true);
        if (action.command === "resume") setPaused(false);
      }
    });
  }, []);

  const handleManualInteraction = useCallback(() => {
    setFocused([]);
    setRotationCommand(null);
  }, []);

  return (
    <section id="stack" className="container-wide scroll-mt-28 overflow-x-clip py-20 sm:py-28">
      <SectionHeading
        eyebrow="Stack"
        title="Tools I work with."
        description="Only technologies backed by my résumé or project source. Drag the sphere to explore."
      />

      <div className="mt-12 grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
        <div>
          <TechSphere
            highlighted={highlighted}
            selected={selected}
            focused={focused}
            rotationCommand={rotationCommand}
            resetSignal={resetSignal}
            paused={paused}
            onPausedChange={setPaused}
            onSelect={setSelected}
            onManualInteraction={handleManualInteraction}
          />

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
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: ACCENTS[category].hex, boxShadow: `0 0 8px ${ACCENTS[category].hex}` }}
                />
                {category}
              </p>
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
          ))}
        </div>
      </div>
    </section>
  );
}
