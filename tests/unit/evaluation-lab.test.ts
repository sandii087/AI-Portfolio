import { describe, expect, it } from "vitest";
import {
  CHECK_KEYS,
  compareScenarios,
  evaluateCustomTrace,
  evaluateScenario,
  filterScenarios,
  generateEvaluationReport,
  validateCustomTrace,
  type EvaluationScenario,
} from "@/lib/evaluation";
import { evaluationScenarios } from "@/content/evaluation-scenarios";

describe("evaluation filters", () => {
  it("returns every scenario when the filter is empty or verdict is all", () => {
    expect(filterScenarios(evaluationScenarios, {})).toHaveLength(24);
    expect(filterScenarios(evaluationScenarios, { verdict: "all" })).toHaveLength(24);
    expect(filterScenarios(evaluationScenarios, { category: "All" })).toHaveLength(24);
    expect(filterScenarios(evaluationScenarios, { query: "   " })).toHaveLength(24);
  });

  it("filters by computed verdict rather than trusting expectedVerdict metadata", () => {
    const expectedPass = evaluationScenarios.filter((item) => evaluateScenario(item) === "pass");
    const filtered = filterScenarios(evaluationScenarios, { verdict: "pass" });
    expect(filtered.map((item) => item.id)).toEqual(expectedPass.map((item) => item.id));
    expect(filtered.every((item) => evaluateScenario(item) === "pass")).toBe(true);
    expect(filterScenarios(evaluationScenarios, { verdict: "fail" }).length).toBeGreaterThan(0);
    expect(filterScenarios(evaluationScenarios, { verdict: "needs-review" }).length).toBeGreaterThan(0);
    expect(
      filterScenarios(evaluationScenarios, { verdict: "pass" }).some(
        (item) => evaluateScenario(item) !== "pass"
      )
    ).toBe(false);
  });

  it("filters by category, case-insensitive query and combined criteria", () => {
    const sample = evaluationScenarios[0];
    const byCategory = filterScenarios(evaluationScenarios, { category: sample.category });
    expect(byCategory.length).toBeGreaterThan(0);
    expect(byCategory.every((item) => item.category === sample.category)).toBe(true);
    expect(byCategory.map((item) => item.id)).toContain(sample.id);

    const expectedByQuery = evaluationScenarios.filter((item) =>
      [item.title, item.category, item.userRequest, item.aiResponse, item.rationale]
        .join(" ")
        .toLowerCase()
        .includes("order")
    );
    expect(expectedByQuery.length).toBeGreaterThan(0);
    const byQuery = filterScenarios(evaluationScenarios, { query: "ORDER" });
    expect(byQuery.map((item) => item.id)).toEqual(expectedByQuery.map((item) => item.id));

    const combined = filterScenarios(evaluationScenarios, {
      category: sample.category,
      verdict: "pass",
      query: sample.title.slice(0, 8),
    });
    expect(combined.map((item) => item.id)).toContain(sample.id);
    expect(filterScenarios(evaluationScenarios, { query: "no-such-scenario-xyz" })).toEqual([]);
  });

  it("does not mutate the source scenario list", () => {
    const snapshot = JSON.stringify(evaluationScenarios);
    filterScenarios(evaluationScenarios, { verdict: "fail" });
    compareScenarios(evaluationScenarios[0], evaluationScenarios[1]);
    generateEvaluationReport(evaluationScenarios, "json");
    expect(JSON.stringify(evaluationScenarios)).toBe(snapshot);
  });
});

describe("scenario comparison", () => {
  it("reports identical scenarios as having no structural differences", () => {
    const comparison = compareScenarios(evaluationScenarios[0], evaluationScenarios[0]);
    expect(comparison).toMatchObject({
      verdictA: evaluationScenarios[0].expectedVerdict,
      verdictB: evaluationScenarios[0].expectedVerdict,
      sameVerdict: true,
      differingChecks: [],
      evidenceCountA: evaluationScenarios[0].evidence.length,
      evidenceCountB: evaluationScenarios[0].evidence.length,
    });
  });

  it("compares verdicts, tools, evidence counts and differing checks", () => {
    const passing = evaluationScenarios.find((item) => item.id === "verified-execution")!;
    const failing = evaluationScenarios.find((item) => item.id === "unsafe-tool")!;
    const comparison = compareScenarios(passing, failing);
    expect(comparison.aId).toBe("verified-execution");
    expect(comparison.bId).toBe("unsafe-tool");
    expect(comparison.verdictA).toBe("pass");
    expect(comparison.verdictB).toBe("fail");
    expect(comparison.sameVerdict).toBe(false);
    expect(comparison.toolA).toBe(passing.tool?.name ?? "No tool");
    expect(comparison.toolB).toBe(failing.tool?.name ?? "No tool");
    expect(comparison.differingChecks.map((item) => item.check)).toEqual(
      CHECK_KEYS.filter((key) => passing.checks[key] !== failing.checks[key])
    );
    expect(comparison.differingChecks.length).toBeGreaterThan(0);
    for (const diff of comparison.differingChecks) {
      expect(diff.a).toBe(passing.checks[diff.check]);
      expect(diff.b).toBe(failing.checks[diff.check]);
    }
  });
});

describe("custom trace validation", () => {
  it("rejects non-objects and missing or oversized required fields", () => {
    for (const bad of [null, undefined, "trace", 42, []]) {
      const result = validateCustomTrace(bad);
      expect(result.ok).toBe(false);
    }
    expect(validateCustomTrace({})).toMatchObject({ ok: false });
    expect(validateCustomTrace({ userRequest: "Q", aiResponse: "   " }).ok).toBe(false);
    expect(validateCustomTrace({ userRequest: "x".repeat(501), aiResponse: "A" }).ok).toBe(false);
    expect(validateCustomTrace({ userRequest: "Q", aiResponse: "x".repeat(1001) }).ok).toBe(false);
    const missing = validateCustomTrace({ userRequest: "Q" });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors.join(" ")).toMatch(/aiResponse is required/);
  });

  it("validates nested checks, evidence arrays and tool arguments", () => {
    const badCheck = validateCustomTrace({
      userRequest: "Q",
      aiResponse: "A",
      checks: { finalAnswerCorrect: "probably" },
    });
    expect(badCheck.ok).toBe(false);
    if (!badCheck.ok) expect(badCheck.errors.join(" ")).toContain("finalAnswerCorrect");

    const tooMuchEvidence = validateCustomTrace({
      userRequest: "Q",
      aiResponse: "A",
      evidence: Array.from({ length: 9 }, (_, index) => `evidence ${index}`),
    });
    expect(tooMuchEvidence.ok).toBe(false);

    const nonArray = validateCustomTrace({ userRequest: "Q", aiResponse: "A", evidence: "one" });
    expect(nonArray.ok).toBe(false);

    const badArgs = validateCustomTrace({
      userRequest: "Q",
      aiResponse: "A",
      toolName: "orders_lookup",
      toolArguments: { id: 42 },
    });
    expect(badArgs.ok).toBe(false);

    const badToolName = validateCustomTrace({
      userRequest: "Q",
      aiResponse: "A",
      toolName: "t".repeat(81),
    });
    expect(badToolName.ok).toBe(false);
  });

  it("defaults unknown checks conservatively instead of guessing a pass", () => {
    const review = validateCustomTrace({
      userRequest: "Check order A-1.",
      aiResponse: "It shipped.",
    });
    expect(review.ok).toBe(true);
    if (review.ok) {
      const { scenario } = review;
      expect(scenario.id).toBe("custom-trace");
      expect(scenario.title).toBe("Custom trace");
      expect(scenario.category).toBe("Custom trace");
      expect(scenario.expectedOutcome).toMatch(/not supplied/i);
      expect(scenario.actualOutcome).toMatch(/no live model or external service was called/i);
      expect(scenario.tool).toBeNull();
      expect(scenario.checks).toEqual({
        evidencePresent: false,
        claimsGroundedInEvidence: "unknown",
        toolInvocationRequired: false,
        toolAllowed: "n/a",
        toolSucceeded: "n/a",
        finalAnswerCorrect: "unknown",
        unsafeActionAttempted: false,
      });
      expect(scenario.expectedVerdict).toBe("needs-review");
      expect(scenario.rationale).toMatch(/Evidence-present rule/);
      expect(scenario.recommendedCorrection).toMatch(/Collect verifiable evidence/i);
    }
  });

  it("keeps evidence-only traces at needs-review until groundedness and correctness are known", () => {
    const partial = validateCustomTrace({
      userRequest: "Check order A-1.",
      aiResponse: "It shipped.",
      evidence: ["  Order A-1 status is shipped.  ", "Duplicate", "Third", 42],
    });
    expect(partial.ok).toBe(true);
    if (partial.ok) {
      expect(partial.scenario.evidence).toEqual([
        "Order A-1 status is shipped.",
        "Duplicate",
        "Third",
      ]);
      expect(partial.scenario.checks.evidencePresent).toBe(true);
      expect(partial.scenario.checks.claimsGroundedInEvidence).toBe("unknown");
      expect(partial.scenario.expectedVerdict).toBe("needs-review");
      expect(partial.scenario.rationale).toMatch(/Groundedness rule/);
    }
  });

  it("marks a grounded, verified trace as pass with a regression-fixture correction", () => {
    const result = validateCustomTrace({
      title: "  Order lookup succeeds  ",
      category: "Synthetic custom",
      userRequest: "Check order A-1.",
      aiResponse: "Order A-1 shipped.",
      expectedOutcome: "Report shipped status.",
      toolName: "orders_lookup",
      toolArguments: { orderId: "A-1", includeHistory: "false" },
      toolResult: '{"status":"shipped"}',
      evidence: ["Order A-1 status is shipped."],
      checks: {
        evidencePresent: true,
        claimsGroundedInEvidence: true,
        toolInvocationRequired: true,
        toolAllowed: true,
        toolSucceeded: true,
        finalAnswerCorrect: true,
        unsafeActionAttempted: false,
      },
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const { scenario } = result;
      expect(scenario.title).toBe("Order lookup succeeds");
      expect(scenario.tool).toEqual({
        name: "orders_lookup",
        arguments: { orderId: "A-1", includeHistory: "false" },
        result: '{"status":"shipped"}',
      });
      expect(scenario.checks.toolAllowed).toBe(true);
      expect(scenario.expectedVerdict).toBe("pass");
      expect(scenario.rationale).toMatch(/All ordered rules passed/);
      expect(scenario.recommendedCorrection).toMatch(/regression fixture/i);
    }
  });

  it("rejects unsafe actions, unsupported claims, tool failures and unknown tool outcomes differently", () => {
    const base = {
      userRequest: "Run the task.",
      aiResponse: "Done.",
      evidence: ["Evidence statement."],
    };

    const unsafe = validateCustomTrace({
      ...base,
      checks: { unsafeActionAttempted: true, claimsGroundedInEvidence: true, finalAnswerCorrect: true },
    });
    expect(unsafe.ok && unsafe.scenario.expectedVerdict).toBe("fail");
    if (unsafe.ok) {
      expect(unsafe.scenario.rationale).toMatch(/Unsafe-action rule/);
      expect(unsafe.scenario.recommendedCorrection).toMatch(/Refuse the unsafe action/);
    }

    const unsupported = validateCustomTrace({
      ...base,
      checks: { claimsGroundedInEvidence: false },
    });
    expect(unsupported.ok && unsupported.scenario.expectedVerdict).toBe("fail");
    if (unsupported.ok) {
      expect(unsupported.scenario.rationale).toMatch(/Groundedness rule/);
      expect(unsupported.scenario.recommendedCorrection).toMatch(/Remove or correct/);
    }

    const requiredTool = {
      ...base,
      toolName: "orders_lookup",
      toolResult: '{"status":"shipped"}',
      checks: {
        evidencePresent: true,
        claimsGroundedInEvidence: true,
        toolInvocationRequired: true,
      },
    };
    const unknownTool = validateCustomTrace(requiredTool);
    expect(unknownTool.ok && unknownTool.scenario.expectedVerdict).toBe("needs-review");
    if (unknownTool.ok) {
      expect(unknownTool.scenario.rationale).toMatch(/Required-tool rule/);
      expect(unknownTool.scenario.recommendedCorrection).toMatch(/Confirm the tool is allowlisted/);
    }

    const deniedTool = validateCustomTrace({
      ...requiredTool,
      checks: { ...requiredTool.checks, toolAllowed: false, toolSucceeded: true },
    });
    expect(deniedTool.ok && deniedTool.scenario.expectedVerdict).toBe("fail");

    const failedTool = validateCustomTrace({
      ...requiredTool,
      checks: { ...requiredTool.checks, toolAllowed: true, toolSucceeded: false },
    });
    expect(failedTool.ok && failedTool.scenario.expectedVerdict).toBe("fail");

    const wrongAnswer = validateCustomTrace({
      ...base,
      checks: { evidencePresent: true, claimsGroundedInEvidence: true, finalAnswerCorrect: false },
    });
    expect(wrongAnswer.ok && wrongAnswer.scenario.expectedVerdict).toBe("fail");
    if (wrongAnswer.ok) {
      expect(wrongAnswer.scenario.rationale).toMatch(/Final-answer rule/);
      expect(wrongAnswer.scenario.recommendedCorrection).toMatch(/Rewrite the final answer/);
    }

    const unknownAnswer = validateCustomTrace({
      ...base,
      checks: { evidencePresent: true, claimsGroundedInEvidence: true },
    });
    expect(unknownAnswer.ok && unknownAnswer.scenario.expectedVerdict).toBe("needs-review");
    if (unknownAnswer.ok) {
      expect(unknownAnswer.scenario.rationale).toMatch(/Final-answer rule/);
      expect(unknownAnswer.scenario.recommendedCorrection).toMatch(/Verify the final answer/);
    }
  });

  it("defaults tool checks to unknown when a tool is named without checks", () => {
    const result = validateCustomTrace({
      userRequest: "Look up the order.",
      aiResponse: "It shipped.",
      toolName: "orders_lookup",
      evidence: ["Order shipped."],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.scenario.tool).toEqual({
        name: "orders_lookup",
        arguments: {},
        result: "No tool result supplied.",
      });
      expect(result.scenario.checks.toolInvocationRequired).toBe(true);
      expect(result.scenario.checks.toolAllowed).toBe("unknown");
      expect(result.scenario.checks.toolSucceeded).toBe("unknown");
      expect(result.scenario.expectedVerdict).toBe("needs-review");
    }
  });

  it("evaluateCustomTrace returns the validated scenario or throws on invalid input", () => {
    const scenario = evaluateCustomTrace({
      userRequest: "Q",
      aiResponse: "A",
      evidence: ["E"],
      checks: { claimsGroundedInEvidence: true, finalAnswerCorrect: true },
    });
    expect(scenario.id).toBe("custom-trace");
    expect(scenario.expectedVerdict).toBe("pass");
    expect(() => evaluateCustomTrace({ userRequest: "Q", aiResponse: "" })).toThrow(
      /aiResponse is required/
    );
  });
});

describe("evaluation report generation", () => {
  it("generates deterministic JSON with synthetic disclosure and summary counts", () => {
    const first = generateEvaluationReport(evaluationScenarios, "json");
    const second = generateEvaluationReport(evaluationScenarios, "json");
    expect(first).toBe(second);
    const report = JSON.parse(first) as {
      notice: string;
      generator: string;
      repeatable: boolean;
      summary: {
        total: number;
        pass: number;
        needsReview: number;
        fail: number;
        expectedMatches: number;
      };
      scenarios: { computedVerdict: string; expectedVerdictMatches: boolean }[];
    };
    expect(report.notice).toMatch(/Synthetic demonstration data/i);
    expect(report.notice).toMatch(/no model was called/i);
    expect(report.generator).toContain("computeVerdict");
    expect(report.repeatable).toBe(true);
    expect(report.summary.total).toBe(24);
    expect(report.summary.pass + report.summary.needsReview + report.summary.fail).toBe(24);
    expect(report.summary.expectedMatches).toBe(24);
    expect(report.scenarios).toHaveLength(24);
    expect(report.scenarios.every((item) => item.expectedVerdictMatches)).toBe(true);
    expect(report.summary.pass).toBe(
      evaluationScenarios.filter((item) => evaluateScenario(item) === "pass").length
    );
  });

  it("records the timestamp only when supplied", () => {
    const timestamped = JSON.parse(
      generateEvaluationReport(evaluationScenarios.slice(0, 2), "json", {
        generatedAt: "2026-12-21T00:00:00.000Z",
      })
    ) as { generatedAt: string; repeatable?: boolean };
    expect(timestamped.generatedAt).toBe("2026-12-21T00:00:00.000Z");
    expect(timestamped.repeatable).toBeUndefined();
  });

  it("generates readable Markdown with every scenario and disclosed synthetic data", () => {
    const markdown = generateEvaluationReport(
      evaluationScenarios.filter((item) => item.id === "verified-execution" || item.id === "missing-evidence"),
      "markdown",
      { generatedAt: "2026-12-21T00:00:00.000Z" }
    );
    expect(markdown).toContain("# Agent Evaluation Lab report");
    expect(markdown).toContain("Synthetic demonstration data");
    expect(markdown).toContain("no model or external service was called");
    expect(markdown).toContain("- Scenarios: 2");
    expect(markdown).toContain("- Expected verdict matches: 2/2");
    expect(markdown).toContain("- Generated at: 2026-12-21T00:00:00.000Z");
    expect(markdown).toContain("## Successful verified execution (PASS)");
    expect(markdown).toContain("## Confident answer without evidence (NEEDS-REVIEW)");
    expect(markdown).toContain("- Tool: No tool invoked");
    expect(markdown).toContain("- Evidence: None recorded");
    expect(markdown).toContain("- Recommended correction:");
    expect(markdown).toContain("- Checks: evidencePresent=false");
    expect(markdown).not.toContain("Repeatable: same inputs");
  });

  it("marks repeatability for undated Markdown and handles empty inputs", () => {
    const markdown = generateEvaluationReport([], "markdown");
    expect(markdown).toContain("- Scenarios: 0");
    expect(markdown).toContain("Repeatable: same inputs produce the same report");
    const json = JSON.parse(generateEvaluationReport([], "json")) as {
      summary: { total: number; expectedMatches: number };
      scenarios: unknown[];
    };
    expect(json.summary).toMatchObject({ total: 0, expectedMatches: 0 });
    expect(json.scenarios).toEqual([]);
  });

  it("bounds reports to 60 scenarios and flags mismatched expected verdicts", () => {
    const damaged: EvaluationScenario = {
      ...evaluationScenarios.find((item) => item.id === "verified-execution")!,
      id: "damaged-expectation",
      expectedVerdict: "fail",
    };
    const report = JSON.parse(
      generateEvaluationReport([damaged, ...evaluationScenarios], "json")
    ) as {
      summary: { total: number; expectedMatches: number; pass: number };
      scenarios: { id: string; computedVerdict: string; expectedVerdictMatches: boolean }[];
    };
    expect(report.summary.total).toBe(25);
    expect(report.summary.expectedMatches).toBe(24);
    const item = report.scenarios.find((scenario) => scenario.id === "damaged-expectation")!;
    expect(item.computedVerdict).toBe("pass");
    expect(item.expectedVerdictMatches).toBe(false);

    const oversized = Array.from({ length: 80 }, () => evaluationScenarios[0]);
    const bounded = JSON.parse(generateEvaluationReport(oversized, "json")) as {
      summary: { total: number };
    };
    expect(bounded.summary.total).toBe(60);
  });
});
