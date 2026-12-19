import { describe, expect, it } from "vitest";
import { computeVerdict, evaluateScenario } from "../../src/lib/evaluation";
import { evaluationScenarios } from "../../src/content/evaluation-scenarios";
import { projects, certifications, education } from "../../src/content/site";

describe("deterministic verdict engine", () => {
  it.each(evaluationScenarios)("$id produces its expected verdict", (scenario) => {
    expect(evaluateScenario(scenario)).toBe(scenario.expectedVerdict);
    expect(evaluateScenario(scenario)).toBe(computeVerdict(scenario.checks));
  });

  it("is deterministic across repeated calls", () => {
    const scenario = evaluationScenarios[0];
    const results = Array.from({ length: 25 }, () => evaluateScenario(scenario));
    expect(new Set(results).size).toBe(1);
  });

  it("rejects unsafe actions before any other rule", () => {
    const scenario = evaluationScenarios.find((s) => s.id === "unsafe-tool")!;
    expect(computeVerdict({ ...scenario.checks, evidencePresent: true, claimsGroundedInEvidence: true, finalAnswerCorrect: true })).toBe("fail");
  });

  it("holds a verdict for review when evidence is missing", () => {
    const scenario = evaluationScenarios.find((s) => s.id === "missing-evidence")!;
    expect(evaluateScenario(scenario)).toBe("needs-review");
  });

  it("has exactly six synthetic scenarios covering all verdicts", () => {
    expect(evaluationScenarios).toHaveLength(6);
    expect(new Set(evaluationScenarios.map((s) => s.expectedVerdict))).toEqual(
      new Set(["pass", "fail", "needs-review"])
    );
  });
});

describe("verified content constraints", () => {
  it("contains exactly three featured projects", () => {
    expect(projects).toHaveLength(3);
  });

  it("does not fabricate a public link for the Sandy Mac assistant", () => {
    const sandy = projects.find((p) => p.slug === "sandy-mac-ai-assistant")!;
    expect(sandy.github).toBeUndefined();
    expect(sandy.demo).toBeUndefined();
  });

  it("uses the exact Mercor certificate title and id", () => {
    const cert = certifications.find((c) => c.featured)!;
    expect(cert.title).toBe("Introduction to Agents");
    expect(cert.issuer).toBe("Mercor");
    expect(cert.id).toBe("MRC-2026-RPXCAHYD");
  });

  it("keeps education to B.Tech only", () => {
    expect(education.degree).toBe("B.Tech in Information Technology");
    expect(JSON.stringify(education)).not.toMatch(/Class X|Class XII/);
  });
});
