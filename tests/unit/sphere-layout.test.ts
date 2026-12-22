import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  assignSlots,
  clampInsideCircle,
  fibonacciSphere,
  fitsCircle,
  projectPoint,
  rectsOverlap,
  selectTiles,
  tileBudget,
  tileRect,
  type TileCandidate,
} from "@/lib/sphere-layout";

function candidate(overrides: Partial<TileCandidate> & { index: number }): TileCandidate {
  return {
    score: 0,
    x: 0,
    y: 0,
    halfWidth: 30,
    halfHeight: 10,
    ...overrides,
  };
}

describe("fibonacciSphere", () => {
  it("returns evenly distributed unit vectors", () => {
    const points = fibonacciSphere(44);
    expect(points).toHaveLength(44);
    for (const point of points) expect(point.length()).toBeCloseTo(1, 6);
    // No two coordinates are identical.
    const keys = new Set(points.map((p) => p.toArray().map((n) => n.toFixed(4)).join(",")));
    expect(keys.size).toBe(44);
  });
});

describe("projectPoint", () => {
  it("projects the front point towards positive depth and keeps the back behind", () => {
    const front = projectPoint(new THREE.Vector3(0, 0, 1), 100);
    expect(front.depth).toBe(1);
    expect(front.x).toBe(0);

    const side = projectPoint(new THREE.Vector3(1, 0, 0), 100);
    expect(side.x).toBeCloseTo(100);
    expect(side.depth).toBe(0);

    const top = projectPoint(new THREE.Vector3(0, 1, 0), 100);
    expect(top.y).toBeCloseTo(-100);
  });
});

describe("fitsCircle", () => {
  it("checks the full rectangle, not just the centre", () => {
    expect(fitsCircle({ x: 0, y: 0, halfWidth: 50, halfHeight: 15 }, 100)).toBe(true);
    // Centre is inside, but the right edge is not.
    expect(fitsCircle({ x: 70, y: 0, halfWidth: 50, halfHeight: 15 }, 100)).toBe(false);
    // Corner test: hypot(60+20, 60+10) > 100.
    expect(fitsCircle({ x: 60, y: 60, halfWidth: 20, halfHeight: 10 }, 100)).toBe(false);
  });
});

describe("clampInsideCircle", () => {
  it("leaves fitting positions untouched", () => {
    expect(clampInsideCircle(10, -5, 20, 8, 100)).toEqual({ x: 10, y: -5 });
  });

  it("pulls overflowing positions inside the limit", () => {
    const clamped = clampInsideCircle(120, 40, 20, 8, 100);
    expect(fitsCircle({ ...clamped, halfWidth: 20, halfHeight: 8 }, 100)).toBe(true);
    expect(Math.abs(clamped.x)).toBeLessThan(120);
  });
});

describe("rectsOverlap", () => {
  it("detects intersection and honours the gap", () => {
    const a = { x1: 0, y1: 0, x2: 10, y2: 10 };
    expect(rectsOverlap(a, { x1: 5, y1: 5, x2: 15, y2: 15 })).toBe(true);
    expect(rectsOverlap(a, { x1: 12, y1: 0, x2: 20, y2: 10 })).toBe(false);
    expect(rectsOverlap(a, { x1: 12, y1: 0, x2: 20, y2: 10 }, 3)).toBe(true);
  });
});

describe("selectTiles", () => {
  it("prefers the highest score", () => {
    const chosen = selectTiles(
      [candidate({ index: 0, score: 0.2 }), candidate({ index: 1, score: 0.9, x: 60 })],
      1,
      100
    );
    expect(chosen).toEqual([1]);
  });

  it("never returns overlapping tiles", () => {
    const chosen = selectTiles(
      [candidate({ index: 0, score: 0.9 }), candidate({ index: 1, score: 0.8, x: 5 })],
      5,
      100
    );
    expect(chosen).toEqual([0]);
  });

  it("rejects tiles that cross the circular boundary", () => {
    const chosen = selectTiles(
      [candidate({ index: 0, score: 0.9, x: 85 }), candidate({ index: 1, score: 0.5, x: 0 })],
      5,
      100
    );
    expect(chosen).toEqual([1]);
  });

  it("respects the tile budget and is deterministic", () => {
    const candidates = Array.from({ length: 12 }, (_, i) =>
      candidate({
        index: i,
        score: 1 - i * 0.01,
        x: -45 + (i % 3) * 45,
        y: Math.floor(i / 3) * 24 - 36,
        halfWidth: 20,
        halfHeight: 8,
      })
    );
    const first = selectTiles(candidates, 3, 100);
    const second = selectTiles([...candidates].reverse(), 3, 100);
    expect(first).toHaveLength(3);
    expect(second).toEqual(first);
  });
});

describe("assignSlots", () => {
  it("assigns every member a distinct, in-bounds, non-overlapping slot", () => {
    const members = [0, 1, 2, 3, 4, 5, 6, 7];
    const sizes = members.map((_, i) => ({ w: 80 + (i % 3) * 10, h: 26 }));
    const slots = assignSlots(members, sizes, 200);
    expect(slots.size).toBe(8);
    const positions = [...slots.values()].map((slot) => `${slot.x.toFixed(2)},${slot.y.toFixed(2)}`);
    expect(new Set(positions).size).toBe(8);
    const rects = [...slots.entries()].map(([index, slot]) =>
      tileRect({
        ...slot,
        halfWidth: (sizes[index].w * 1.05) / 2,
        halfHeight: (sizes[index].h * 1.05) / 2,
      })
    );
    for (const rect of rects) {
      const candidate = {
        x: (rect.x1 + rect.x2) / 2,
        y: (rect.y1 + rect.y2) / 2,
        halfWidth: (rect.x2 - rect.x1) / 2,
        halfHeight: (rect.y2 - rect.y1) / 2,
      };
      expect(fitsCircle(candidate, 200)).toBe(true);
    }
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        expect(rectsOverlap(rects[i], rects[j])).toBe(false);
      }
    }
  });
});

describe("tileBudget", () => {
  it("adapts density to the viewport", () => {
    expect(tileBudget(390, 380)).toBeGreaterThanOrEqual(3);
    expect(tileBudget(390, 380)).toBeLessThanOrEqual(5);
    expect(tileBudget(1440, 460)).toBeGreaterThanOrEqual(6);
    expect(tileBudget(1440, 460)).toBeLessThanOrEqual(8);
    expect(tileBudget(900, 900, true)).toBeGreaterThan(8);
  });
});
