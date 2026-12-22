/**
 * Deterministic layout helpers for the technology globe.
 *
 * The globe is a rigid sphere: every technology keeps one fixed 3D coordinate
 * and the whole object rotates with a single quaternion. Labels are never
 * pushed around; visibility is decided by depth, density and a stable
 * rectangle test. These pure functions make that logic unit-testable.
 */

import * as THREE from "three";

export type Rect = { x1: number; y1: number; x2: number; y2: number };

export type TileCandidate = {
  index: number;
  /** Higher wins. Depth plus stable bonuses (category, selection, current). */
  score: number;
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
};

/** Evenly distributed unit vectors on a sphere (Fibonacci/golden spiral). */
export function fibonacciSphere(count: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = count > 1 ? 1 - (i / (count - 1)) * 2 : 0;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    points.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
  }
  return points;
}

/**
 * Project a rotated unit vector into screen offsets (px) around the globe
 * centre. A gentle perspective keeps the front of the globe slightly larger
 * without flinging labels towards the rim.
 */
export function projectPoint(
  point: THREE.Vector3,
  orbitRadius: number,
  perspective = 0.16
): { x: number; y: number; depth: number } {
  const factor = 1 + point.z * perspective;
  return {
    x: point.x * orbitRadius * factor,
    y: -point.y * orbitRadius * factor,
    depth: point.z,
  };
}

export function tileRect(candidate: {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
}): Rect {
  return {
    x1: candidate.x - candidate.halfWidth,
    y1: candidate.y - candidate.halfHeight,
    x2: candidate.x + candidate.halfWidth,
    y2: candidate.y + candidate.halfHeight,
  };
}

/** True when all four corners of the tile are inside the circular boundary. */
export function fitsCircle(
  candidate: { x: number; y: number; halfWidth: number; halfHeight: number },
  limit: number
): boolean {
  return (
    Math.hypot(Math.abs(candidate.x) + candidate.halfWidth, Math.abs(candidate.y) + candidate.halfHeight) <=
    limit
  );
}

/**
 * Pull a tile centre towards the globe centre until its complete bounding
 * rectangle fits inside the circular limit. Used for tiles that are fading
 * out so no partially visible tile can ever cross the boundary.
 */
export function clampInsideCircle(
  x: number,
  y: number,
  halfWidth: number,
  halfHeight: number,
  limit: number
): { x: number; y: number } {
  if (Math.hypot(Math.abs(x) + halfWidth, Math.abs(y) + halfHeight) <= limit) return { x, y };
  const a = x * x + y * y;
  if (a < 1e-6) return { x: 0, y: 0 };
  const b = Math.abs(x) * halfWidth + Math.abs(y) * halfHeight;
  const c = halfWidth * halfWidth + halfHeight * halfHeight - limit * limit;
  const discriminant = Math.max(0, b * b - a * c);
  const t = Math.max(0, Math.min(1, (-b + Math.sqrt(discriminant)) / a));
  const px = x * t;
  const py = y * t;
  // Guard against floating-point drift so the corner is strictly inside.
  const corner = Math.hypot(Math.abs(px) + halfWidth, Math.abs(py) + halfHeight);
  if (corner > limit) {
    const shrink = limit / corner;
    return { x: px * shrink, y: py * shrink };
  }
  return { x: px, y: py };
}

export function rectsOverlap(a: Rect, b: Rect, gap = 0): boolean {
  return !(
    a.x2 + gap <= b.x1 ||
    b.x2 + gap <= a.x1 ||
    a.y2 + gap <= b.y1 ||
    b.y2 + gap <= a.y1
  );
}

/**
 * Greedy, deterministic tile selection: strongest candidate first, keeping
 * only tiles that fully fit the circular boundary and do not overlap an
 * already accepted tile. Positions are never adjusted, so a tile can only
 * appear or disappear - never jump.
 */
export function selectTiles(
  candidates: TileCandidate[],
  maxCount: number,
  limit: number,
  gap = 4
): number[] {
  const sorted = [...candidates].sort((a, b) => b.score - a.score || a.index - b.index);
  const accepted: Rect[] = [];
  const chosen: number[] = [];
  for (const candidate of sorted) {
    if (chosen.length >= maxCount) break;
    if (!fitsCircle(candidate, limit)) continue;
    const rect = tileRect(candidate);
    if (accepted.some((other) => rectsOverlap(other, rect, gap))) continue;
    accepted.push(rect);
    chosen.push(candidate.index);
  }
  return chosen;
}

/**
 * Lay a category's tiles out on a stable sunflower constellation inside the
 * circle. Slots are assigned widest-first so every tile is fully readable,
 * inside the boundary and never overlapping.
 */
export function assignSlots(
  members: number[],
  sizes: { w: number; h: number }[],
  limit: number,
  safety = 1.05,
  gap = 6
): Map<number, { x: number; y: number }> {
  const result = new Map<number, { x: number; y: number }>();
  if (members.length === 0) return result;
  const slotCount = Math.max(16, members.length + 8);
  const slots: { x: number; y: number }[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < slotCount; i += 1) {
    const radius = limit * 0.66 * Math.sqrt((i + 0.6) / slotCount);
    const angle = i * goldenAngle;
    slots.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.92 });
  }
  const ordered = [...members].sort((a, b) => (sizes[b]?.w ?? 0) - (sizes[a]?.w ?? 0));
  const placed: Rect[] = [];
  let slotIndex = 0;
  for (const member of ordered) {
    const size = sizes[member] ?? { w: 84, h: 26 };
    const halfWidth = (size.w * safety) / 2;
    const halfHeight = (size.h * safety) / 2;
    let assigned = false;
    for (; slotIndex < slots.length; slotIndex += 1) {
      const candidate = { ...slots[slotIndex], halfWidth, halfHeight };
      if (!fitsCircle(candidate, limit - 6)) continue;
      const rect = tileRect(candidate);
      if (placed.some((other) => rectsOverlap(other, rect, gap))) continue;
      placed.push(rect);
      result.set(member, slots[slotIndex]);
      slotIndex += 1;
      assigned = true;
      break;
    }
    if (!assigned) break;
  }
  return result;
}

/** Adaptive tile budget: 3-5 on phones, 6-8 on desktop, more when immersive. */
export function tileBudget(width: number, height: number, immersive = false): number {
  const shortSide = Math.min(width, height);
  if (immersive) return Math.max(3, Math.min(12, Math.round(shortSide / 62)));
  if (width < 420) return Math.max(3, Math.min(5, Math.round(width / 85)));
  return Math.max(6, Math.min(8, Math.round(shortSide / 58)));
}
