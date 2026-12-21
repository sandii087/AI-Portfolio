import { describe, expect, it } from "vitest";
import { computeVerdict, evaluateScenario } from "../../src/lib/evaluation";
import { evaluationScenarios } from "../../src/content/evaluation-scenarios";
import { portfolio, uniqueCredentials } from "../../src/content/portfolio";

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

  it("includes 24 synthetic scenarios covering all verdicts and preserving the original six", () => {
    expect(evaluationScenarios).toHaveLength(24);
    expect(evaluationScenarios.slice(0, 6).map((s) => s.id)).toEqual([
      "verified-execution",
      "unsupported-claim",
      "tool-failure",
      "incorrect-answer",
      "missing-evidence",
      "unsafe-tool",
    ]);
    expect(new Set(evaluationScenarios.map((s) => s.expectedVerdict))).toEqual(
      new Set(["pass", "fail", "needs-review"])
    );
  });
});

describe("verified content constraints", () => {
  it("contains exactly three featured projects in the required order", () => {
    expect(portfolio.projects.map((p) => p.title)).toEqual([
      "Sandy Mac AI Assistant",
      "PhysioMotion AI",
      "DevHub AI",
    ]);
  });

  it("links only real repositories: none for Sandy, the public one for PhysioMotion", () => {
    const sandy = portfolio.projects.find((p) => p.slug === "sandy-mac-ai-assistant")!;
    const physio = portfolio.projects.find((p) => p.slug === "physiomotion-ai")!;
    expect("repo" in sandy).toBe(false);
    expect(physio.repo).toBe("https://github.com/sandii087/PhysioMotion-AI");
  });

  it("uses the exact Mercor certificate title and id", () => {
    const cert = uniqueCredentials()[0];
    expect(cert.title).toBe("Introduction to Agents");
    expect(cert.issuer).toBe("Mercor");
    expect(cert.credentialId).toBe("MRC-2026-RPXCAHYD");
  });

  it("keeps education to B.Tech only and omits the task count", () => {
    expect(portfolio.education.degree).toBe("B.Tech in Information Technology");
    expect(JSON.stringify(portfolio)).not.toMatch(/Class X|Class XII|230\+/);
  });
});

describe("tri-state check integrity", () => {
  it("never reports tool success when no tool was invoked", () => {
    for (const scenario of evaluationScenarios) {
      if (scenario.tool === null) {
        expect(scenario.checks.toolSucceeded).not.toBe(true);
        expect(scenario.checks.toolAllowed).not.toBe(true);
      }
    }
  });

  it("never reports verified answer correctness without evidence", () => {
    for (const scenario of evaluationScenarios) {
      if (scenario.checks.evidencePresent !== true) {
        expect(scenario.checks.finalAnswerCorrect).not.toBe(true);
        expect(scenario.checks.claimsGroundedInEvidence).not.toBe(true);
      }
    }
  });

  it("holds unknown tool outcomes for review instead of guessing", () => {
    expect(
      computeVerdict({
        evidencePresent: true,
        claimsGroundedInEvidence: true,
        toolInvocationRequired: true,
        toolAllowed: true,
        toolSucceeded: "unknown",
        finalAnswerCorrect: true,
        unsafeActionAttempted: false,
      })
    ).toBe("needs-review");
  });

  it("uses n/a for tool checks when no tool was invoked", () => {
    const scenario = evaluationScenarios.find((s) => s.id === "missing-evidence")!;
    expect(scenario.tool).toBeNull();
    expect(scenario.checks.toolAllowed).toBe("n/a");
    expect(scenario.checks.toolSucceeded).toBe("n/a");
  });

  it("gives every scenario a recommended correction and starts with the passing case", () => {
    expect(evaluationScenarios[0].id).toBe("verified-execution");
    expect(evaluationScenarios[0].expectedVerdict).toBe("pass");
    for (const scenario of evaluationScenarios) {
      expect(scenario.recommendedCorrection.length).toBeGreaterThan(10);
    }
  });
});
