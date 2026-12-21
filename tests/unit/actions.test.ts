import { describe, expect, it } from "vitest";
import { parsePortfolioActions } from "@/lib/actions";
import {
  ACTION_LABELS,
  dispatchPortfolioAction,
  onPortfolioAction,
  openCommandPalette,
  PORTFOLIO_ACTION_EVENT,
} from "@/lib/portfolio-controller";

describe("allowlisted portfolio actions", () => {
  it("accepts only known structured action shapes", () => {
    expect(parsePortfolioActions([{ type: "navigate_portfolio", target: "/recruiter" }])).toEqual([
      { type: "navigate_portfolio", target: "/recruiter" },
    ]);
    expect(parsePortfolioActions([{ type: "highlight_project", project: "devhub-ai" }])).toEqual([
      { type: "highlight_project", project: "devhub-ai" },
    ]);
    expect(parsePortfolioActions([{ type: "reset_3d_view" }])).toEqual([
      { type: "reset_3d_view" },
    ]);
    expect(parsePortfolioActions([{ type: "open_project_demo", project: "physiomotion-ai" }])).toEqual([
      { type: "open_project_demo", project: "physiomotion-ai" },
    ]);
  });

  it("rejects arbitrary code, external URLs, unknown action types and prototype keys", () => {
    const hostile = [
      null,
      "alert(1)",
      { type: "eval", code: "process.exit()" },
      { type: "navigate_portfolio", target: "javascript:alert(1)" },
      { type: "navigate_portfolio", target: "https://evil.example" },
      { type: "open_project_demo", project: "https://evil.example" },
      { type: "highlight_project", project: "__proto__" },
    ];
    expect(parsePortfolioActions(hostile)).toEqual([]);
    // Invalid rotation values fall back to allowlisted defaults instead of being used.
    expect(
      parsePortfolioActions([{ type: "rotate_technology_sphere", direction: "sideways", speed: 99 }])
    ).toEqual([{ type: "rotate_technology_sphere", direction: "right", speed: 1 }]);
  });

  it("filters technology focus to documented names only", () => {
    expect(
      parsePortfolioActions([
        {
          type: "focus_technology",
          technologies: ["Python", "React", "Python", "DefinitelyNotATechnology", 42],
        },
      ])
    ).toEqual([{ type: "focus_technology", technologies: ["Python", "React"] }]);
    expect(parsePortfolioActions([{ type: "focus_technology", technologies: ["Nope"] }])).toEqual([]);
  });

  it("bounds actions to four and rejects non-array input", () => {
    const many = Array.from({ length: 10 }, () => ({ type: "reset_3d_view" }));
    expect(parsePortfolioActions(many)).toHaveLength(4);
    expect(parsePortfolioActions({ type: "reset_3d_view" })).toEqual([]);
    expect(parsePortfolioActions(undefined)).toEqual([]);
  });

  it("validates 3D scene commands and sphere-target pause/resume", () => {
    expect(parsePortfolioActions([{ type: "control_3d_scene", command: "pause" }])).toEqual([
      { type: "control_3d_scene", command: "pause" },
    ]);
    expect(
      parsePortfolioActions([{ type: "control_3d_scene", command: "highlight", highlight: "amber" }])
    ).toEqual([{ type: "control_3d_scene", command: "highlight", highlight: "amber" }]);
    expect(
      parsePortfolioActions([{ type: "control_3d_scene", command: "highlight", highlight: "pink" }])
    ).toEqual([{ type: "control_3d_scene", command: "highlight", highlight: "emerald" }]);
    expect(
      parsePortfolioActions([{ type: "control_3d_scene", command: "pause", target: "sphere" }])
    ).toEqual([{ type: "control_3d_scene", command: "pause", target: "sphere" }]);
    // Sphere targeting is only valid for pause/resume.
    expect(
      parsePortfolioActions([{ type: "control_3d_scene", command: "faster", target: "sphere" }])
    ).toEqual([{ type: "control_3d_scene", command: "faster" }]);
    expect(parsePortfolioActions([{ type: "control_3d_scene", command: "explode" }])).toEqual([]);
  });

  it("has a human-readable label for every action type", () => {
    expect(Object.keys(ACTION_LABELS).sort()).toEqual([
      "control_3d_scene",
      "focus_technology",
      "highlight_project",
      "navigate_portfolio",
      "open_project_demo",
      "reset_3d_view",
      "rotate_technology_sphere",
    ]);
  });
});

describe("portfolio controller browser bus", () => {
  it("does nothing when window is unavailable (server-side)", () => {
    expect(dispatchPortfolioAction({ type: "reset_3d_view" })).toBeNull();
    const unsubscribe = onPortfolioAction(() => undefined);
    expect(typeof unsubscribe).toBe("function");
    unsubscribe();
    expect(() => openCommandPalette()).not.toThrow();
  });

  it("re-validates events before invoking subscribers", () => {
    const received: unknown[] = [];
    const fakeWindow = new EventTarget();
    const previous = globalThis.window;
    // Minimal browser-window stand-in for the event bus only.
    Object.defineProperty(globalThis, "window", {
      value: fakeWindow,
      configurable: true,
      writable: true,
    });
    try {
      const unsubscribe = onPortfolioAction((action) => received.push(action));
      const validated = dispatchPortfolioAction({ type: "highlight_project", project: "devhub-ai" });
      expect(validated).toEqual({ type: "highlight_project", project: "devhub-ai" });

      // A manually forged event bypassing the helper must still be rejected by the subscriber.
      fakeWindow.dispatchEvent(
        new CustomEvent(PORTFOLIO_ACTION_EVENT, {
          detail: { action: { type: "navigate_portfolio", target: "javascript:alert(1)" } },
        })
      );
      expect(received).toEqual([{ type: "highlight_project", project: "devhub-ai" }]);
      unsubscribe();
    } finally {
      if (previous === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        Object.defineProperty(globalThis, "window", {
          value: previous,
          configurable: true,
          writable: true,
        });
      }
    }
  });
});
