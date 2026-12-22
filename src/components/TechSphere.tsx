"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import * as THREE from "three";
import {
  TECHS,
  shortNameFor,
  type Category,
  type Tech,
} from "@/content/tech-stack";
import {
  assignSlots,
  clampInsideCircle,
  fibonacciSphere,
  projectPoint,
  selectTiles,
  tileBudget,
  type TileCandidate,
} from "@/lib/sphere-layout";
import TechIcon from "@/components/TechIcon";
import {
  LuChevronLeft,
  LuChevronRight,
  LuList,
  LuMaximize2,
  LuMinimize2,
  LuPause,
  LuPlay,
  LuRotateCcw,
  LuX,
} from "react-icons/lu";

const TechGlobe = dynamic(() => import("@/components/TechGlobe"), { ssr: false });

const AUTO_SPEED = (Math.PI * 2) / 150; // one revolution every 150 seconds
const DRAG_RADIANS_PER_PX = 0.0052;
const INERTIA_DAMPING = 0.93;
const TILE_SAFETY = 1.05; // covers the slight hover lift without clipping
const ORBIT_RATIO = 0.75;
const FRONT = new THREE.Vector3(0, 0, 1);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const DEFAULT_QUATERNION = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-0.14, 0.42, 0, "YXZ")
);

// Reused per-frame maths objects (one globe instance per page).
const scratchVector = new THREE.Vector3();
const scratchYaw = new THREE.Quaternion();
const scratchPitch = new THREE.Quaternion();

export const CATEGORY_ACCENTS: Record<Category, string> = {
  Languages: "#a7f3d0",
  Frontend: "#34d399",
  Backend: "#fbbf24",
  Databases: "#67e8f9",
  "AI & Agents": "#6ee7b7",
  "Developer Tools": "#94a3b8",
  "Cloud & Deployment": "#7dd3fc",
  Testing: "#c4b5fd",
  Design: "#f472b6",
};

type RotationCommand = {
  id: number;
  direction: "up" | "down" | "left" | "right";
  speed: number;
};

type Props = {
  activeCategory: Category | null;
  highlighted: Category | null;
  selected: Tech | null;
  focused: string[];
  rotationCommand: RotationCommand | null;
  resetSignal: number;
  paused: boolean;
  onPausedChange: (paused: boolean) => void;
  onSelect: (tech: Tech) => void;
  onManualInteraction: () => void;
  onCategoryChange: (category: Category | null) => void;
};

export default function TechSphere({
  activeCategory,
  highlighted,
  selected,
  focused,
  rotationCommand,
  resetSignal,
  paused,
  onPausedChange,
  onSelect,
  onManualInteraction,
  onCategoryChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const markerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tileSizes = useRef<{ w: number; h: number }[]>([]);
  const rotationRef = useRef(DEFAULT_QUATERNION.clone());
  const velocityRef = useRef({ x: 0, y: 0 });
  const targetRef = useRef<THREE.Quaternion | null>(null);
  const holdRef = useRef(false);
  const visibleRef = useRef<Set<number>>(new Set());
  const showAtRef = useRef<number[]>(new Array(TECHS.length).fill(0));
  const shownRef = useRef<boolean[]>(new Array(TECHS.length).fill(false));
  const lastHideRef = useRef(0);
  const spinRef = useRef({ x: 0, y: 0, speed: 1 });
  const slotMapRef = useRef<Map<number, { x: number; y: number }> | null>(null);
  const slotsDirtyRef = useRef(true);
  const displayRef = useRef(
    Array.from({ length: TECHS.length }, () => ({ x: 0, y: 0, ready: false }))
  );
  const projectedPool = useRef(
    Array.from({ length: TECHS.length }, () => ({ x: 0, y: 0, depth: 0 }))
  );
  const state = useRef({
    q: DEFAULT_QUATERNION.clone(),
    dragging: false,
    lastX: 0,
    lastY: 0,
    moved: 0,
    hovered: false,
    focusWithin: false,
  });

  // Props mirrored into refs so the animation loop never re-subscribes.
  const selectedRef = useRef<Tech | null>(null);
  const focusedRef = useRef<string[]>([]);
  const categoryRef = useRef<Category | null>(null);
  const highlightedRef = useRef<Category | null>(null);
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const immersiveRef = useRef(false);
  const inViewRef = useRef(true);
  selectedRef.current = selected;
  focusedRef.current = focused;
  categoryRef.current = activeCategory;
  highlightedRef.current = highlighted;
  pausedRef.current = paused;

  const points = useMemo(() => fibonacciSphere(TECHS.length), []);

  const [pausedUi, setPausedUi] = useState(paused);
  const [immersive, setImmersive] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [quality, setQuality] = useState<"high" | "low">("high");
  const [inView, setInView] = useState(true);
  immersiveRef.current = immersive;

  useEffect(() => setPausedUi(paused), [paused]);
  useEffect(() => {
    inViewRef.current = inView;
  }, [inView]);

  // Detect WebGL support once; adapt quality to the device.
  useEffect(() => {
    let supported = false;
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
      supported = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
    setWebgl(supported);
    const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency : undefined;
    setQuality(window.innerWidth < 640 || (typeof cores === "number" && cores <= 4) ? "low" : "high");
    reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Stop the WebGL loop when the globe is outside the viewport.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "160px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Immersive view: dialog semantics, Escape to exit, no page scroll behind.
  useEffect(() => {
    if (!immersive) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setImmersive(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [immersive]);

  // Cache tile dimensions; re-measure on resize, font load and layout mode.
  const measureTiles = useCallback(() => {
    tileSizes.current = tileRefs.current.map((node) =>
      node ? { w: node.offsetWidth, h: node.offsetHeight } : { w: 84, h: 26 }
    );
    slotsDirtyRef.current = true;
  }, []);

  useEffect(() => {
    measureTiles();
    document.fonts?.ready.then(measureTiles).catch(() => undefined);
    const el = containerRef.current;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measureTiles);
      observer.observe(el);
    }
    window.addEventListener("resize", measureTiles);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measureTiles);
    };
  }, [measureTiles, immersive]);

  useEffect(() => {
    slotsDirtyRef.current = true;
  }, [activeCategory, immersive]);

  // Aim the globe so the selected technology or active category faces front.
  useEffect(() => {
    if (selected) {
      const index = TECHS.findIndex((tech) => tech.name === selected.name);
      if (index >= 0) {
        targetRef.current = new THREE.Quaternion().setFromUnitVectors(points[index], FRONT);
        holdRef.current = false;
        return;
      }
    }
    if (activeCategory) {
      const members: number[] = [];
      TECHS.forEach((tech, index) => {
        if (tech.category === activeCategory) members.push(index);
      });
      if (members.length === 0) {
        targetRef.current = null;
        return;
      }
      // Try every member as the front anchor and keep the orientation where
      // the category is most front-facing and central (best readable spread).
      let best = new THREE.Quaternion().setFromUnitVectors(points[members[0]], FRONT);
      let bestScore = Number.NEGATIVE_INFINITY;
      for (const anchor of members) {
        const candidate = new THREE.Quaternion().setFromUnitVectors(points[anchor], FRONT);
        let score = 0;
        for (const member of members) {
          const v = scratchVector.copy(points[member]).applyQuaternion(candidate);
          if (v.z <= 0.2) continue;
          const factor = 1 + v.z * 0.16;
          const distance = Math.hypot(v.x * factor, v.y * factor);
          score += (v.z > 0.35 ? 2 : 0) + v.z + Math.max(0, 0.75 - distance) * 1.5;
        }
        if (score > bestScore) {
          bestScore = score;
          best = candidate;
        }
      }
      targetRef.current = best;
      holdRef.current = false;
      return;
    }
    targetRef.current = null;
    holdRef.current = false;
  }, [selected, activeCategory, points]);

  // NEXA rotation commands drive the same quaternion as drag input.
  useEffect(() => {
    if (!rotationCommand) {
      spinRef.current = { x: 0, y: 0, speed: 1 };
      return;
    }
    spinRef.current = {
      x: rotationCommand.direction === "up" ? -1 : rotationCommand.direction === "down" ? 1 : 0,
      y: rotationCommand.direction === "left" ? -1 : rotationCommand.direction === "right" ? 1 : 0,
      speed: rotationCommand.speed,
    };
    onPausedChange(false);
  }, [rotationCommand, onPausedChange]);

  const resetView = useCallback(() => {
    const s = state.current;
    s.q.copy(DEFAULT_QUATERNION);
    s.dragging = false;
    velocityRef.current = { x: 0, y: 0 };
    targetRef.current = null;
    holdRef.current = false;
    onPausedChange(false);
  }, [onPausedChange]);

  useEffect(() => {
    if (resetSignal === 0) return;
    resetView();
  }, [resetSignal, resetView]);

  // Single animation loop: rigid quaternion rotation + imperative DOM writes.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let raf = 0;
    let last = performance.now();

    const step = (dt: number) => {
      const s = state.current;
      const q = s.q;
      if (targetRef.current) {
        const t = 1 - Math.pow(0.0005, dt);
        q.slerp(targetRef.current, Math.min(1, t));
        if (q.angleTo(targetRef.current) < 0.008) {
          q.copy(targetRef.current);
          targetRef.current = null;
          holdRef.current = true;
        }
      } else if (!s.dragging) {
        const spin = spinRef.current;
        if (spin.y !== 0) {
          q.premultiply(scratchYaw.setFromAxisAngle(Y_AXIS, spin.y * spin.speed * 0.012 * dt * 60));
        }
        if (spin.x !== 0) {
          q.premultiply(scratchPitch.setFromAxisAngle(X_AXIS, spin.x * spin.speed * 0.008 * dt * 60));
        }
        const canAutoRotate =
          !s.hovered &&
          !s.focusWithin &&
          !selectedRef.current &&
          !pausedRef.current &&
          !categoryRef.current &&
          !reducedRef.current &&
          !holdRef.current;
        if (canAutoRotate) {
          q.premultiply(scratchYaw.setFromAxisAngle(Y_AXIS, AUTO_SPEED * dt));
        }
        const velocity = velocityRef.current;
        if (Math.abs(velocity.x) > 0.00005 || Math.abs(velocity.y) > 0.00005) {
          q.premultiply(scratchYaw.setFromAxisAngle(Y_AXIS, velocity.x * dt * 60));
          q.premultiply(scratchPitch.setFromAxisAngle(X_AXIS, velocity.y * dt * 60));
          const damp = Math.pow(INERTIA_DAMPING, dt * 60);
          velocity.x *= damp;
          velocity.y *= damp;
        }
      }
      q.normalize();
      rotationRef.current.copy(q);
    };

    const paint = (dt: number) => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (width < 40 || height < 40) return;
      const limit = Math.min(width, height) / 2 - 6;
      const orbit = limit * ORBIT_RATIO;
      const budget = tileBudget(width, height, immersiveRef.current);
      const q = state.current.q;
      const projected = projectedPool.current;
      const highlightedCategory = highlightedRef.current;

      for (let i = 0; i < TECHS.length; i += 1) {
        scratchVector.copy(points[i]).applyQuaternion(q);
        const p = projectPoint(scratchVector, orbit);
        projected[i].x = p.x;
        projected[i].y = p.y;
        projected[i].depth = p.depth;

        const marker = markerRefs.current[i];
        if (marker) {
          const scale = 0.65 + Math.max(0, p.depth) * 0.45;
          const dim =
            highlightedCategory !== null && TECHS[i].category !== highlightedCategory ? 0.3 : 1;
          marker.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(2)})`;
          marker.style.opacity = ((0.1 + Math.max(0, p.depth) * 0.5) * dim).toFixed(3);
        }
      }

      const selectedName = selectedRef.current?.name ?? null;
      const focusedNames = focusedRef.current;
      const category = categoryRef.current;
      const previous = visibleRef.current;

      // Category focus gathers every member into a stable constellation.
      // Otherwise the front cap is packed greedily by depth.
      let slotMap: Map<number, { x: number; y: number }> | null = null;
      let chosenSet: Set<number>;
      if (category) {
        if (slotsDirtyRef.current || !slotMapRef.current) {
          const members: number[] = [];
          TECHS.forEach((tech, index) => {
            if (tech.category === category) members.push(index);
          });
          slotMapRef.current = assignSlots(members, tileSizes.current, limit);
          slotsDirtyRef.current = false;
        }
        slotMap = slotMapRef.current;
        chosenSet = new Set(slotMap.keys());
      } else {
        slotMapRef.current = null;
        const candidates: TileCandidate[] = [];
        for (let i = 0; i < TECHS.length; i += 1) {
          const p = projected[i];
          const tech = TECHS[i];
          const isSelected = tech.name === selectedName;
          const isFocused = focusedNames.includes(tech.name);
          if (p.depth <= 0.32 && !isSelected && !isFocused) continue;
          const size = tileSizes.current[i] ?? { w: 84, h: 26 };
          let score = p.depth;
          if (isFocused) score += 0.9;
          if (isSelected) score += 1.2;
          // Hysteresis: an already visible tile is not displaced by a near tie.
          if (previous.has(i)) score += 0.08;
          candidates.push({
            index: i,
            score,
            x: p.x,
            y: p.y,
            halfWidth: (size.w * TILE_SAFETY) / 2,
            halfHeight: (size.h * TILE_SAFETY) / 2,
          });
        }
        chosenSet = new Set(selectTiles(candidates, budget, limit - 4));
      }

      const chosen = [...chosenSet];
      const now = performance.now();
      const showAt = showAtRef.current;
      const shown = shownRef.current;
      visibleRef.current = chosenSet;
      if (el.dataset.visibleTiles !== String(chosen.length)) {
        el.dataset.visibleTiles = String(chosen.length);
      }

      // Any label that starts fading out delays incoming labels globally, so
      // two labels are never painted on top of each other.
      for (let i = 0; i < TECHS.length; i += 1) {
        if (shown[i] && !chosenSet.has(i)) lastHideRef.current = now;
      }

      for (let i = 0; i < TECHS.length; i += 1) {
        const node = tileRefs.current[i];
        if (!node) continue;
        const p = projected[i];
        const isChosen = chosenSet.has(i);
        if (isChosen && !previous.has(i)) {
          showAt[i] = Math.max(showAt[i], lastHideRef.current + 260);
        }
        const isVisible = isChosen && now >= showAt[i];
        shown[i] = isVisible;
        const dimmed =
          highlightedCategory !== null && TECHS[i].category !== highlightedCategory;
        const size = tileSizes.current[i] ?? { w: 84, h: 26 };
        // Visible tiles already fit; fading tiles are clamped so they can never
        // be partially painted outside the circular boundary.
        const slot = slotMap?.get(i);
        const target = slot ?? clampInsideCircle(
          p.x,
          p.y,
          (size.w * TILE_SAFETY) / 2,
          (size.h * TILE_SAFETY) / 2,
          limit - 4
        );
        const display = displayRef.current[i];
        if (!display.ready) {
          display.x = target.x;
          display.y = target.y;
          display.ready = true;
        } else {
          const smoothing = category ? 0.12 : 0.4;
          const factor = 1 - Math.pow(1 - smoothing, dt * 60);
          display.x += (target.x - display.x) * factor;
          display.y += (target.y - display.y) * factor;
          // Snap once settled so a paused globe is exactly frozen.
          if (Math.abs(target.x - display.x) < 0.05) display.x = target.x;
          if (Math.abs(target.y - display.y) < 0.05) display.y = target.y;
        }
        node.style.transform = `translate3d(${display.x.toFixed(1)}px, ${display.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        node.style.opacity = isVisible ? "1" : "0";
        node.style.filter = dimmed ? "brightness(0.4)" : "none";
        node.style.zIndex = String(30 + Math.round((p.depth + 1) * 30));
        node.style.pointerEvents = isVisible ? "auto" : "none";
        node.tabIndex = isVisible ? 0 : -1;
        if (node.dataset.visible !== String(isVisible)) {
          node.dataset.visible = String(isVisible);
        }
        if (node.dataset.depth !== p.depth.toFixed(2)) {
          node.dataset.depth = p.depth.toFixed(2);
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (inViewRef.current) {
        step(dt);
        paint(dt);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const down = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const s = state.current;
      s.dragging = true;
      s.moved = 0;
      s.lastX = event.clientX;
      s.lastY = event.clientY;
      velocityRef.current = { x: 0, y: 0 };
      targetRef.current = null;
      holdRef.current = false;
      onManualInteraction();
      onPausedChange(false);
      const target = event.target as Element | null;
      try {
        target?.setPointerCapture?.(event.pointerId);
      } catch {
        /* best effort */
      }
    };
    const move = (event: PointerEvent) => {
      const s = state.current;
      if (!s.dragging) return;
      const dx = event.clientX - s.lastX;
      const dy = event.clientY - s.lastY;
      s.moved += Math.abs(dx) + Math.abs(dy);
      if (dx !== 0) {
        s.q.premultiply(scratchYaw.setFromAxisAngle(Y_AXIS, dx * DRAG_RADIANS_PER_PX));
      }
      if (dy !== 0) {
        s.q.premultiply(scratchPitch.setFromAxisAngle(X_AXIS, dy * DRAG_RADIANS_PER_PX));
      }
      velocityRef.current = {
        x: Math.max(-0.12, Math.min(0.12, dx * DRAG_RADIANS_PER_PX * 0.55)),
        y: Math.max(-0.12, Math.min(0.12, dy * DRAG_RADIANS_PER_PX * 0.55)),
      };
      s.lastX = event.clientX;
      s.lastY = event.clientY;
    };
    const up = () => {
      state.current.dragging = false;
    };
    const enter = () => {
      state.current.hovered = true;
    };
    const leave = () => {
      state.current.hovered = false;
    };
    const focusIn = () => {
      state.current.focusWithin = true;
    };
    const focusOut = () => {
      state.current.focusWithin = false;
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", focusIn);
    el.addEventListener("focusout", focusOut);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focusin", focusIn);
      el.removeEventListener("focusout", focusOut);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [points, onManualInteraction, onPausedChange]);

  const togglePaused = useCallback(() => {
    const next = !pausedRef.current;
    onPausedChange(next);
    setPausedUi(next);
    if (!next) {
      holdRef.current = false;
    }
  }, [onPausedChange]);

  const stepTechnology = useCallback(
    (direction: 1 | -1) => {
      const currentIndex = selected ? TECHS.findIndex((tech) => tech.name === selected.name) : -1;
      const next = (currentIndex + direction + TECHS.length) % TECHS.length;
      onSelect(TECHS[next]);
    },
    [selected, onSelect]
  );

  const accent = activeCategory ? CATEGORY_ACCENTS[activeCategory] : "#a7f3d0";

  return (
    <div
      className={
        immersive
          ? "fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#050a09]/95 p-3 backdrop-blur-xl sm:p-6"
          : ""
      }
      role={immersive ? "dialog" : undefined}
      aria-modal={immersive ? true : undefined}
      aria-label={immersive ? "Immersive technology globe" : undefined}
    >
      {immersive && (
        <button
          type="button"
          onClick={() => setImmersive(false)}
          aria-label="Exit immersive view"
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white/70 backdrop-blur hover:text-white"
        >
          <LuX aria-hidden className="h-4 w-4" />
        </button>
      )}

      <div className="relative flex w-full flex-col items-center">
        <div
          ref={containerRef}
          tabIndex={0}
          role="group"
          aria-label="Interactive technology sphere. Drag or use arrow keys to rotate."
          data-focused={focused.join(",")}
          data-ai-rotation={
            rotationCommand ? `${rotationCommand.direction}:${rotationCommand.speed}` : "none"
          }
          data-visible-tiles="0"
          onKeyDown={(event) => {
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
              event.preventDefault();
              const direction = event.key.replace("Arrow", "").toLowerCase();
              const dx = direction === "left" ? -1 : direction === "right" ? 1 : 0;
              const dy = direction === "down" ? 1 : direction === "up" ? -1 : 0;
              state.current.q.premultiply(
                scratchYaw.setFromAxisAngle(Y_AXIS, dx * 0.09)
              );
              state.current.q.premultiply(
                scratchPitch.setFromAxisAngle(X_AXIS, dy * 0.09)
              );
              targetRef.current = null;
              holdRef.current = false;
              onManualInteraction();
              onPausedChange(false);
            }
            if (event.key === "Escape" && immersive) setImmersive(false);
          }}
          className={`relative mx-auto touch-pan-y select-none overflow-hidden rounded-full outline-none transition-[width,height] duration-500 ease-out focus-visible:ring-2 focus-visible:ring-emerald-200/50 ${
            immersive
              ? "h-[min(78vh,92vw,780px)] w-[min(78vh,92vw,780px)] cursor-grab active:cursor-grabbing"
              : "h-[min(92vw,520px)] w-[min(92vw,520px)] cursor-grab active:cursor-grabbing"
          }`}
        >
          {/* Floating shadow anchors the globe in the page. */}
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-1 left-1/2 h-4 w-3/5 -translate-x-1/2 rounded-[50%] bg-black/60 blur-xl"
          />
          {webgl === true && (
            <TechGlobe
              rotation={rotationRef}
              quality={quality}
              active={inView}
              className="absolute inset-0"
            />
          )}
          {webgl !== true && (
            <div aria-hidden className="tech-sphere pointer-events-none absolute inset-[3%] rounded-full" />
          )}
          {/* Crisp glass rim and sheen: sharp at any DPR, independent of WebGL. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[2%] rounded-full"
            style={{
              background:
                "radial-gradient(circle at 30% 22%, rgba(255,255,255,0.10), transparent 32%), radial-gradient(circle at 68% 76%, rgba(52,211,153,0.10), transparent 48%)",
              boxShadow:
                "inset 0 0 0 1px rgba(167,243,208,0.12), inset -20px -28px 70px rgba(0,0,0,0.45), inset 12px 18px 60px rgba(255,255,255,0.03)",
            }}
          />

          {/* Rear-facing technologies fade into subtle markers. */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {TECHS.map((tech, index) => (
              <span
                key={tech.name}
                ref={(node) => {
                  markerRefs.current[index] = node;
                }}
                className="tech-marker absolute left-1/2 top-1/2 h-[5px] w-[5px] rounded-full will-change-transform"
                style={{
                  background: CATEGORY_ACCENTS[tech.category],
                  boxShadow: `0 0 6px ${CATEGORY_ACCENTS[tech.category]}`,
                  opacity: 0,
                }}
              />
            ))}
          </div>

          {/* Every technology stays mounted; only the readable front tiles are shown. */}
          {TECHS.map((tech, index) => {
            const short = shortNameFor(tech);
            return (
              <button
                key={tech.name}
                ref={(node) => {
                  tileRefs.current[index] = node;
                }}
                type="button"
                tabIndex={-1}
                data-tech-tile
                data-tech-name={tech.name}
                title={`${tech.name} · ${tech.category}`}
                onClick={() => {
                  if (state.current.moved < 6) onSelect(tech);
                }}
                className="tech-tile absolute left-1/2 top-1/2 flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-[5px] font-sans text-[11px] font-medium tracking-[0.01em] text-white/90 will-change-transform sm:text-[12px]"
                style={
                  {
                    "--tech-accent": CATEGORY_ACCENTS[tech.category],
                    opacity: 0,
                  } as CSSProperties
                }
              >
                <TechIcon name={tech.name} className="h-3.5 w-3.5 shrink-0" />
                <span>{short}</span>
                {/* Keep the full name in the accessible name without hiding the
                    visible short label (label-in-name rule). */}
                {short !== tech.name && <span className="sr-only"> ({tech.name})</span>}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 font-mono text-[10px] text-white/55">
          <span className="mr-1">drag to rotate</span>
          <button
            type="button"
            onClick={togglePaused}
            aria-pressed={pausedUi}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 backdrop-blur hover:border-emerald-200/40 hover:text-white/80"
          >
            {pausedUi ? (
              <LuPlay aria-hidden className="h-3 w-3" />
            ) : (
              <LuPause aria-hidden className="h-3 w-3" />
            )}
            {pausedUi ? "resume rotation" : "pause rotation"}
          </button>
          <button
            type="button"
            onClick={() => stepTechnology(-1)}
            aria-label="Previous technology"
            className="grid h-6 w-6 place-items-center rounded-full border border-white/10 bg-white/[0.03] backdrop-blur hover:border-emerald-200/40 hover:text-white/80"
          >
            <LuChevronLeft aria-hidden className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => stepTechnology(1)}
            aria-label="Next technology"
            className="grid h-6 w-6 place-items-center rounded-full border border-white/10 bg-white/[0.03] backdrop-blur hover:border-emerald-200/40 hover:text-white/80"
          >
            <LuChevronRight aria-hidden className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 backdrop-blur hover:border-emerald-200/40 hover:text-white/80"
          >
            <LuRotateCcw aria-hidden className="h-3 w-3" />
            reset view
          </button>
          <button
            type="button"
            onClick={() => setImmersive((value) => !value)}
            aria-pressed={immersive}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 backdrop-blur hover:border-emerald-200/40 hover:text-white/80"
          >
            {immersive ? (
              <LuMinimize2 aria-hidden className="h-3 w-3" />
            ) : (
              <LuMaximize2 aria-hidden className="h-3 w-3" />
            )}
            {immersive ? "exit immersive view" : "immersive view"}
          </button>
          <button
            type="button"
            onClick={() => setListOpen((value) => !value)}
            aria-expanded={listOpen}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 backdrop-blur hover:border-emerald-200/40 hover:text-white/80"
          >
            <LuList aria-hidden className="h-3 w-3" />
            list view
          </button>
        </div>

        {activeCategory && (
          <div className="mt-2 flex items-center gap-2 font-mono text-[10px] text-white/50">
            <span
              aria-hidden
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: accent, boxShadow: `0 0 8px ${accent}` }}
            />
            filtering: {activeCategory}
            <button
              type="button"
              onClick={() => onCategoryChange(null)}
              className="rounded-full border border-white/10 px-2 py-0.5 hover:border-emerald-200/40 hover:text-white/80"
            >
              clear
            </button>
          </div>
        )}

        {listOpen && (
          <div className="glass-soft mt-3 max-h-56 w-full max-w-[460px] overflow-y-auto rounded-2xl p-3">
            <ul className="flex flex-wrap gap-1.5">
              {TECHS.map((tech) => (
                <li key={tech.name}>
                  <button
                    type="button"
                    onClick={() => onSelect(tech)}
                    className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] transition-colors ${
                      selected?.name === tech.name
                        ? "border-emerald-200/50 text-emerald-100"
                        : "border-white/10 text-white/60 hover:border-emerald-200/30 hover:text-white"
                    }`}
                  >
                    <TechIcon name={tech.name} className="h-3 w-3" />
                    {tech.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
