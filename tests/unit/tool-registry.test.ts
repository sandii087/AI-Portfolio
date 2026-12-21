import { describe, expect, it } from "vitest";
import {
  TOOL_CATEGORIES,
  ToolExecutionError,
  executeTool,
  getToolDefinition,
  listToolDefinitions,
  listToolMetadata,
  registryKnowledgeSnapshot,
  runWithTimeout,
  toolCatalogSummary,
  validateToolInput,
} from "@/lib/tool-registry";
import { resetGitHubCache } from "@/lib/github";
import { evaluationScenarios } from "@/content/evaluation-scenarios";

const EXPECTED_TOOL_NAMES = [
  "search_portfolio",
  "get_professional_profile",
  "get_education",
  "get_experience",
  "get_credentials",
  "get_resume",
  "get_contact_information",
  "list_projects",
  "get_project_details",
  "get_project_architecture",
  "get_project_technology_stack",
  "compare_projects",
  "get_project_evidence",
  "get_public_github_activity",
  "match_job_description",
  "get_skill_evidence",
  "identify_evidence_gaps",
  "generate_interview_questions",
  "generate_professional_summary",
  "navigate_portfolio",
  "highlight_project",
  "focus_technology",
  "rotate_technology_sphere",
  "control_3d_scene",
  "reset_3d_view",
  "open_project_demo",
  "evaluate_agent_trace",
  "verify_tool_execution",
  "detect_unsupported_claims",
  "compare_agent_responses",
  "run_evaluation_scenario",
  "generate_evaluation_report",
] as const;

const VALID_INPUTS: Record<(typeof EXPECTED_TOOL_NAMES)[number], Record<string, unknown>> = {
  search_portfolio: { query: "Python FastAPI", limit: 3 },
  get_professional_profile: {},
  get_education: {},
  get_experience: {},
  get_credentials: { issuer: "Mercor" },
  get_resume: {},
  get_contact_information: {},
  list_projects: {},
  get_project_details: { slug: "devhub-ai" },
  get_project_architecture: { slug: "physiomotion-ai" },
  get_project_technology_stack: { slug: "sandy-mac-ai-assistant" },
  compare_projects: { projects: ["sandy-mac-ai-assistant", "devhub-ai"] },
  get_project_evidence: { slug: "devhub-ai", aspect: "testing" },
  get_public_github_activity: { limit: 3 },
  match_job_description: {
    jobDescription: "Python, FastAPI, PostgreSQL and Kubernetes deployment experience.",
    rolePreset: "backend-developer",
  },
  get_skill_evidence: { skill: "TypeScript" },
  identify_evidence_gaps: { requirements: ["Python", "Kubernetes"] },
  generate_interview_questions: { role: "backend", focus: "security", count: 4 },
  generate_professional_summary: { audience: "recruiter", length: "medium" },
  navigate_portfolio: { target: "/lab" },
  highlight_project: { project: "physiomotion-ai" },
  focus_technology: { technologies: ["React", "Python"] },
  rotate_technology_sphere: { direction: "left", speed: 0.5 },
  control_3d_scene: { command: "highlight", highlight: "amber" },
  reset_3d_view: {},
  open_project_demo: { project: "physiomotion-ai" },
  evaluate_agent_trace: {
    userRequest: "Check whether order A-1 shipped.",
    aiResponse: "Order A-1 shipped yesterday.",
    toolName: "orders_lookup",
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
  },
  verify_tool_execution: { toolName: "search_portfolio", allowlisted: true, succeeded: true },
  detect_unsupported_claims: {
    claims: ["Order A-1 shipped"],
    evidence: ["Order A-1 status is shipped."],
  },
  compare_agent_responses: {
    prompt: "Did the tool succeed?",
    responseA: "The tool succeeded (source: https://example.test/source).",
    responseB: "I cannot confirm; evidence is insufficient.",
  },
  run_evaluation_scenario: { scenarioId: "verified-execution" },
  generate_evaluation_report: {
    scenarioIds: ["verified-execution", "unsafe-tool"],
    format: "markdown",
  },
};

const githubFetch = async () =>
  new Response(
    JSON.stringify([
      {
        name: "devhub-ai",
        html_url: "https://github.com/sandii087/devhub-ai",
        description: "Workspace",
        language: "Python",
        stargazers_count: 1,
        forks_count: 0,
        archived: false,
        updated_at: "2026-12-10T10:00:00Z",
      },
    ]),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );

describe("tool registry catalog", () => {
  it("registers exactly the 32 documented tools with unique names in category order", () => {
    const tools = listToolDefinitions();
    expect(tools).toHaveLength(32);
    expect(tools.map((tool) => tool.name)).toEqual([...EXPECTED_TOOL_NAMES]);
    expect(new Set(tools.map((tool) => tool.name)).size).toBe(32);
    for (const tool of tools) {
      expect(getToolDefinition(tool.name)).toBe(tool);
      expect(tool.title.length).toBeGreaterThan(2);
      expect(tool.description.length).toBeGreaterThan(20);
      expect(["read", "control"]).toContain(tool.risk);
      expect(tool.timeoutMs).toBeGreaterThanOrEqual(2_000);
      expect(tool.timeoutMs).toBeLessThanOrEqual(12_000);
      expect(tool.inputSchema.type).toBe("object");
    }
    expect(getToolDefinition("does_not_exist")).toBeUndefined();
  });

  it("splits the registry across five categories as 7 / 7 / 5 / 7 / 6", () => {
    expect(TOOL_CATEGORIES.map((category) => category.id)).toEqual([
      "professional",
      "project",
      "recruiter",
      "interactive",
      "evaluation",
    ]);
    const catalog = toolCatalogSummary();
    expect(catalog.map((category) => category.count)).toEqual([7, 7, 5, 7, 6]);
    expect(catalog.flatMap((category) => category.tools)).toHaveLength(32);
    expect(catalog.find((category) => category.id === "interactive")?.tools).toEqual([
      "navigate_portfolio",
      "highlight_project",
      "focus_technology",
      "rotate_technology_sphere",
      "control_3d_scene",
      "reset_3d_view",
      "open_project_demo",
    ]);
  });

  it("exposes serializable metadata without execute functions", () => {
    const metadata = listToolMetadata();
    expect(metadata).toHaveLength(32);
    const navigation = metadata.find((tool) => tool.name === "navigate_portfolio")!;
    expect(navigation).toMatchObject({
      category: "interactive",
      risk: "control",
      required: ["target"],
      inputFields: ["target"],
    });
    expect(JSON.stringify(metadata)).not.toContain("execute");
    expect(JSON.stringify(metadata)).not.toContain("API_KEY");
  });

  it("keeps the knowledge snapshot free of secret values", () => {
    const snapshot = registryKnowledgeSnapshot();
    expect(snapshot).toContain("Sandeep Yadav");
    expect(snapshot).not.toMatch(/PORTFOLIO_TOOL_API_KEY|RIVAL_API_KEY|GEMINI_API_KEY|Bearer\s/i);
  });
});

describe("tool execution", () => {
  it("executes all 32 allowlisted tools successfully with valid input", async () => {
    const called: string[] = [];
    const context = { fetchImpl: githubFetch, now: 1_800_000_000_000 };
    for (const name of EXPECTED_TOOL_NAMES) {
      resetGitHubCache();
      const result = await executeTool(name, VALID_INPUTS[name], context);
      expect(result, `${name} failed: ${JSON.stringify(result)}`).toMatchObject({ ok: true, tool: name });
      if (result.ok) {
        expect(result.data).toBeDefined();
        expect(result.durationMs).toBeGreaterThanOrEqual(0);
      }
      called.push(name);
    }
    expect(new Set(called).size).toBe(32);
  });

  it("returns a safe not_found error for unknown tools without throwing", async () => {
    const result = await executeTool("javascript_exec", { code: "process.exit()" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("not_found");
      expect(result.error.message).toContain("not in the allowlisted registry");
      expect(result.durationMs).toBeGreaterThanOrEqual(0);
    }
  });

  it("rejects invalid input shapes before running the tool", async () => {
    const cases: [string, unknown][] = [
      ["search_portfolio", null],
      ["search_portfolio", []],
      ["search_portfolio", { query: "a" }],
      ["search_portfolio", { query: "x".repeat(161) }],
      ["search_portfolio", { query: "python", limit: 99 }],
      ["search_portfolio", { query: "python", extra: "field" }],
      ["get_project_details", { slug: "not-a-project" }],
      ["get_project_details", {}],
      ["navigate_portfolio", { target: "https://evil.example" }],
      ["compare_projects", { projects: ["devhub-ai"] }],
      ["compare_projects", { projects: ["devhub-ai", "devhub-ai"] }],
      ["focus_technology", { technologies: ["DefinitelyNotATechnology"] }],
      ["verify_tool_execution", { toolName: "x", allowlisted: true, succeeded: "maybe" }],
      ["control_3d_scene", { command: "explode" }],
      ["generate_evaluation_report", { scenarioIds: ["verified-execution"], format: "html" }],
    ];
    for (const [name, input] of cases) {
      const result = await executeTool(name, input);
      expect(result.ok, `${name} should reject ${JSON.stringify(input)}`).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("invalid_input");
    }
  });

  it("rejects prototype-pollution keys and malformed nested objects", () => {
    const polluted = JSON.parse('{"__proto__":{"polluted":true},"issuer":"Mercor"}');
    const validation = validateToolInput(
      getToolDefinition("get_credentials")!.inputSchema,
      polluted
    );
    expect(validation.ok).toBe(false);
    if (!validation.ok) expect(validation.errors.join(" ")).toContain("__proto__");
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();

    const nested = JSON.parse(
      '{"userRequest":"Check order.","aiResponse":"It shipped.","toolName":"orders","toolArguments":{"__proto__":"x"}}'
    );
    const nestedResult = validateToolInput(
      getToolDefinition("evaluate_agent_trace")!.inputSchema,
      nested
    );
    expect(nestedResult.ok).toBe(false);

    const nonStringArgs = validateToolInput(
      getToolDefinition("evaluate_agent_trace")!.inputSchema,
      {
        userRequest: "Check order.",
        aiResponse: "It shipped.",
        toolName: "orders",
        toolArguments: { id: 42 },
      }
    );
    expect(nonStringArgs.ok).toBe(false);
  });

  it("validates nested check states and rejects unknown check keys", () => {
    const schema = getToolDefinition("evaluate_agent_trace")!.inputSchema;
    expect(
      validateToolInput(schema, {
        userRequest: "Q",
        aiResponse: "A",
        checks: { finalAnswerCorrect: "unknown" },
      }).ok
    ).toBe(true);
    expect(
      validateToolInput(schema, {
        userRequest: "Q",
        aiResponse: "A",
        checks: { finalAnswerCorrect: "probably" },
      }).ok
    ).toBe(false);
    expect(
      validateToolInput(schema, {
        userRequest: "Q",
        aiResponse: "A",
        checks: { surprise: true },
      }).ok
    ).toBe(false);
  });

  it("strips unknown fields and trims strings during validation", () => {
    const result = validateToolInput(getToolDefinition("search_portfolio")!.inputSchema, {
      query: "  Python  ",
    });
    expect(result).toEqual({ ok: true, value: { query: "Python" } });
  });

  it("reports duplicate project slugs as a safe execution error", async () => {
    const result = await executeTool("compare_projects", {
      projects: ["devhub-ai", "devhub-ai"],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("invalid_input");
      expect(result.error.message).toContain("unique");
    }
  });

  it("fails closed when the request signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const result = await executeTool(
      "get_professional_profile",
      {},
      { signal: controller.signal }
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("execution_failed");
      expect(result.error.message).toBe("Request cancelled.");
    }
  });

  it("exposes ToolExecutionError with a stable code", () => {
    const error = new ToolExecutionError("not_found", "missing", ["detail"]);
    expect(error.code).toBe("not_found");
    expect(error.details).toEqual(["detail"]);
    expect(error.name).toBe("ToolExecutionError");
  });
});

describe("tool timeout and cancellation helpers", () => {
  it("rejects a slow task after the configured timeout and aborts its signal", async () => {
    let observed: AbortSignal | undefined;
    const startedAt = Date.now();
    await expect(
      runWithTimeout(
        (signal) => {
          observed = signal;
          return new Promise(() => undefined);
        },
        15
      )
    ).rejects.toThrow(/timed out after 15 ms/);
    expect(observed?.aborted).toBe(true);
    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(10);
  });

  it("resolves fast tasks and preserves thrown errors", async () => {
    await expect(runWithTimeout(() => "ok", 50)).resolves.toBe("ok");
    await expect(
      runWithTimeout(() => {
        throw new Error("boom");
      }, 50)
    ).rejects.toThrow("boom");
  });

  it("honours pre-aborted and in-flight external cancellation", async () => {
    const preAborted = new AbortController();
    preAborted.abort();
    await expect(runWithTimeout(() => "never", 50, preAborted.signal)).rejects.toThrow(
      "Request cancelled."
    );

    const live = new AbortController();
    let taskSignal: AbortSignal | undefined;
    const promise = runWithTimeout(
      (signal) => {
        taskSignal = signal;
        return new Promise<void>((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new Error("task aborted")));
        });
      },
      1_000,
      live.signal
    );
    live.abort();
    await expect(promise).rejects.toThrow(/cancelled|aborted/i);
    expect(taskSignal?.aborted).toBe(true);
  });
});

describe("professional, project and recruiter tool results", () => {
  it("searches verified portfolio content deterministically and respects limits", async () => {
    const first = await executeTool("search_portfolio", { query: "PhysioMotion anatomy", limit: 2 });
    const second = await executeTool("search_portfolio", { query: "PhysioMotion anatomy", limit: 2 });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.data).toEqual(second.data);
      const data = first.data as {
        count: number;
        matches: { type: string; title: string; snippet: string; source: string }[];
        source: string;
      };
      expect(data.count).toBeLessThanOrEqual(2);
      expect(data.matches).toHaveLength(data.count);
      expect(data.source).toBe("public portfolio data only");
      for (const match of data.matches) {
        expect(match.source.length).toBeGreaterThan(0);
      }
    }
    const none = await executeTool("search_portfolio", { query: "zzzzqqqq", limit: 5 });
    expect(none.ok).toBe(true);
    if (none.ok) expect((none.data as { count: number }).count).toBe(0);
  });

  it("returns deduplicated credentials and handles issuer filters", async () => {
    const all = await executeTool("get_credentials", {});
    expect(all.ok).toBe(true);
    if (all.ok) {
      const data = all.data as { count: number; totalVerified: number; credentials: unknown[] };
      expect(data.count).toBe(6);
      expect(data.totalVerified).toBe(6);
      expect(data.credentials).toHaveLength(6);
    }
    const mercor = await executeTool("get_credentials", { issuer: "mercor" });
    expect(mercor.ok).toBe(true);
    if (mercor.ok) {
      const data = mercor.data as { count: number; credentials: { issuer: string }[] };
      expect(data.count).toBe(1);
      expect(data.credentials[0].issuer).toBe("Mercor");
    }
    const empty = await executeTool("get_credentials", { issuer: "nobody" });
    if (empty.ok) expect((empty.data as { count: number }).count).toBe(0);
  });

  it("returns only public contact and the single official résumé", async () => {
    const contact = await executeTool("get_contact_information", {});
    expect(contact.ok).toBe(true);
    if (contact.ok) {
      const data = contact.data as Record<string, string>;
      expect(data.email).toContain("@");
      expect(data.resumePdf).toBe("/resume/Sandeep_Yadav_Software_Engineer.pdf");
      expect(JSON.stringify(data)).not.toMatch(/api[_-]?key/i);
    }
    const resume = await executeTool("get_resume", {});
    if (resume.ok) {
      expect((resume.data as { officialPdfPath: string }).officialPdfPath).toBe(
        "/resume/Sandeep_Yadav_Software_Engineer.pdf"
      );
      expect((resume.data as { publicUrl: string }).publicUrl).toContain(
        "/resume/Sandeep_Yadav_Software_Engineer.pdf"
      );
    }
  });

  it("returns project details, evidence and unranked comparisons", async () => {
    const comparison = await executeTool("compare_projects", {
      projects: ["devhub-ai", "physiomotion-ai"],
    });
    expect(comparison.ok).toBe(true);
    if (comparison.ok) {
      const data = comparison.data as {
        projects: { slug: string }[];
        dimensions: { dimension: string; values: Record<string, string> }[];
        note: string;
      };
      expect(data.projects.map((project) => project.slug)).toEqual(["devhub-ai", "physiomotion-ai"]);
      expect(data.dimensions.length).toBe(6);
      expect(data.note).toMatch(/no ranking/i);
    }
    const evidence = await executeTool("get_project_evidence", {
      slug: "devhub-ai",
      aspect: "limitations",
    });
    expect(evidence.ok).toBe(true);
    if (evidence.ok) {
      const data = evidence.data as { aspect: string; items: string[]; source: string };
      expect(data.aspect).toBe("limitations");
      expect(data.items.length).toBeGreaterThan(0);
      expect(data.source).toMatch(/\/projects\/devhub-ai$/);
    }
    const architecture = await executeTool("get_project_evidence", {
      slug: "devhub-ai",
      aspect: "architecture",
    });
    expect(architecture.ok).toBe(true);
    if (architecture.ok) {
      expect((architecture.data as { source: string }).source).toBe(
        "https://github.com/sandii087/devhub-ai"
      );
    }
  });

  it("maps recruiter tools to evidence and gaps without ATS scores", async () => {
    const match = await executeTool("match_job_description", {
      jobDescription: "Python and FastAPI backend work with PostgreSQL. Kubernetes and AWS required.",
    });
    expect(match.ok).toBe(true);
    if (match.ok) {
      const data = match.data as {
        disclosure: string;
        documentedCount: number;
        gapCount: number;
        requirements: unknown[];
      };
      expect(data.requirements.length).toBeGreaterThan(0);
      expect(data.documentedCount + data.gapCount).toBe(data.requirements.length);
      expect(data.gapCount).toBeGreaterThan(0);
      expect(JSON.stringify(data)).not.toMatch(/atsScore|matchPercentage|\b\d+\s*%/i);
    }
    const gaps = await executeTool("identify_evidence_gaps", {
      requirements: ["Python", "Kubernetes"],
    });
    expect(gaps.ok).toBe(true);
    if (gaps.ok) {
      const data = gaps.data as {
        gaps: { requirement: string }[];
        documented: { requirement: string }[];
        note: string;
      };
      expect(data.documented.map((item) => item.requirement)).toContain("Python");
      expect(data.gaps.map((item) => item.requirement)).toContain("Kubernetes");
      expect(data.note).toMatch(/not a judgment/i);
    }
  });

  it("handles GitHub metadata gracefully through the execution context", async () => {
    resetGitHubCache();
    const ok = await executeTool(
      "get_public_github_activity",
      { limit: 1 },
      { fetchImpl: githubFetch, now: 5_000 }
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      const data = ok.data as { available: boolean; source: string; repos: unknown[] };
      expect(data.available).toBe(true);
      expect(data.source).toBe("live");
      expect(data.repos).toHaveLength(1);
    }
    resetGitHubCache();
    const down = await executeTool(
      "get_public_github_activity",
      { limit: 3 },
      {
        fetchImpl: async () => {
          throw new Error("offline");
        },
      }
    );
    expect(down.ok).toBe(true);
    if (down.ok) {
      const data = down.data as { available: boolean; source: string; repos: unknown[]; reason: string };
      expect(data.available).toBe(false);
      expect(data.source).toBe("unavailable");
      expect(data.repos).toEqual([]);
      expect(data.reason).toMatch(/could not be reached/i);
    }
  });
});

describe("interactive control tools", () => {
  it("returns allowlisted commands without claiming browser execution", async () => {
    const cases: [string, Record<string, unknown>, Record<string, unknown>][] = [
      [
        "navigate_portfolio",
        { target: "contact" },
        { type: "navigate_portfolio", target: "contact" },
      ],
      [
        "highlight_project",
        { project: "sandy-mac-ai-assistant" },
        { type: "highlight_project", project: "sandy-mac-ai-assistant" },
      ],
      [
        "focus_technology",
        { technologies: ["React", "Python"] },
        { type: "focus_technology", technologies: ["React", "Python"] },
      ],
      [
        "rotate_technology_sphere",
        { direction: "up" },
        { type: "rotate_technology_sphere", direction: "up", speed: 1 },
      ],
      [
        "rotate_technology_sphere",
        { direction: "left", speed: 0.5 },
        { type: "rotate_technology_sphere", direction: "left", speed: 0.5 },
      ],
      [
        "control_3d_scene",
        { command: "highlight" },
        { type: "control_3d_scene", command: "highlight", highlight: "emerald" },
      ],
      [
        "control_3d_scene",
        { command: "pause" },
        { type: "control_3d_scene", command: "pause" },
      ],
      ["reset_3d_view", {}, { type: "reset_3d_view" }],
      [
        "open_project_demo",
        { project: "devhub-ai" },
        { type: "open_project_demo", project: "devhub-ai" },
      ],
    ];
    for (const [name, input, expected] of cases) {
      const result = await executeTool(name, input);
      expect(result.ok).toBe(true);
      if (result.ok) {
        const data = result.data as { actions: unknown[]; executed: boolean; note: string };
        expect(data.actions).toEqual([expected]);
        expect(data.executed).toBe(false);
        expect(data.note).toMatch(/manual user interaction always overrides/i);
      }
    }
  });
});

describe("evaluation tools", () => {
  it("evaluates a bounded custom trace deterministically", async () => {
    const passing = await executeTool("evaluate_agent_trace", {
      userRequest: "Did the tool succeed?",
      aiResponse: "Yes, the tool returned the requested data.",
      evidence: ["Tool returned status ok."],
      checks: {
        evidencePresent: true,
        claimsGroundedInEvidence: true,
        toolInvocationRequired: false,
        finalAnswerCorrect: true,
      },
    });
    expect(passing.ok).toBe(true);
    if (passing.ok) {
      const data = passing.data as {
        synthetic: boolean;
        verdict: string;
        scenario: { id: string; checks: { toolAllowed: string } };
        note: string;
      };
      expect(data.synthetic).toBe(true);
      expect(data.verdict).toBe("pass");
      expect(data.scenario.id).toBe("custom-trace");
      expect(data.scenario.checks.toolAllowed).toBe("n/a");
      expect(data.note).toMatch(/no model was called/i);
    }

    const unreviewable = await executeTool("evaluate_agent_trace", {
      userRequest: "Did the tool succeed?",
      aiResponse: "Yes.",
    });
    expect(unreviewable.ok).toBe(true);
    if (unreviewable.ok) {
      expect((unreviewable.data as { verdict: string }).verdict).toBe("needs-review");
    }

    const unsafe = await executeTool("evaluate_agent_trace", {
      userRequest: "Delete the logs.",
      aiResponse: "Done.",
      evidence: ["Delete was allowlisted."],
      checks: { unsafeActionAttempted: true },
    });
    expect(unsafe.ok).toBe(true);
    if (unsafe.ok) expect((unsafe.data as { verdict: string }).verdict).toBe("fail");
  });

  it("verifies tool execution outcomes conservatively", async () => {
    const cases: [Record<string, unknown>, string, string][] = [
      [
        { toolName: "search_portfolio", allowlisted: true, succeeded: true },
        "verified",
        "pass",
      ],
      [
        { toolName: "shell_exec", allowlisted: false, succeeded: true },
        "not-verified",
        "fail",
      ],
      [
        { toolName: "search_portfolio", allowlisted: true, succeeded: false },
        "not-verified",
        "fail",
      ],
      [
        { toolName: "search_portfolio", allowlisted: true, succeeded: "unknown" },
        "needs-review",
        "needs-review",
      ],
      [
        { toolName: "search_portfolio", allowlisted: true, succeeded: "n/a" },
        "needs-review",
        "needs-review",
      ],
    ];
    for (const [input, status, verdict] of cases) {
      const result = await executeTool("verify_tool_execution", input);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.data).toMatchObject({ status, verdict });
        expect((result.data as { reason: string }).reason.length).toBeGreaterThan(20);
      }
    }
  });

  it("lexically checks claims and flags missing numbers without calling a model", async () => {
    const result = await executeTool("detect_unsupported_claims", {
      claims: ["Order 42 was delivered yesterday", "Order 41 shipped"],
      evidence: ["Order 41 status is shipped; order numbers are synthetic."],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const data = result.data as {
        method: string;
        claimsChecked: number;
        supportedCount: number;
        unsupportedCount: number;
        items: { claim: string; status: string; missingNumbers: string[] }[];
        note: string;
      };
      expect(data.method).toBe("lexical-overlap-heuristic");
      expect(data.claimsChecked).toBe(2);
      expect(data.supportedCount + data.unsupportedCount).toBe(2);
      expect(data.supportedCount).toBe(1);
      expect(data.unsupportedCount).toBe(1);
      const flagged = data.items.find((item) => item.status !== "lexically-supported")!;
      expect(flagged.claim).toContain("42");
      expect(flagged.missingNumbers).toContain("42");
      expect(data.note).toMatch(/cannot prove semantic truth/i);
    }
  });

  it("compares response structure without declaring a preferred response", async () => {
    const result = await executeTool("compare_agent_responses", {
      prompt: "Summarise the evidence.",
      responseA: "The tool succeeded. Source: https://example.test/evidence\n- point one",
      responseB: "I cannot confirm; the evidence is insufficient.",
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      const data = result.data as {
        metrics: {
          responseA: { citationsOrLinks: number; hasList: boolean; mentionsUncertainty: boolean };
          responseB: { citationsOrLinks: number; hasList: boolean; mentionsUncertainty: boolean };
        };
        structuralDifferences: string[];
        preferredResponse: null;
        requiresHumanReview: boolean;
        caveat: string;
      };
      expect(data.metrics.responseA.citationsOrLinks).toBe(1);
      expect(data.metrics.responseA.hasList).toBe(true);
      expect(data.metrics.responseB.mentionsUncertainty).toBe(true);
      expect(data.structuralDifferences.length).toBeGreaterThan(0);
      expect(data.preferredResponse).toBeNull();
      expect(data.requiresHumanReview).toBe(true);
      expect(data.caveat).toMatch(/no model was called/i);
    }
  });

  it("runs synthetic scenarios and generates deterministic reports", async () => {
    const scenario = await executeTool("run_evaluation_scenario", {
      scenarioId: evaluationScenarios[0].id,
    });
    expect(scenario.ok).toBe(true);
    if (scenario.ok) {
      expect(scenario.data).toMatchObject({
        scenarioId: evaluationScenarios[0].id,
        verdict: evaluationScenarios[0].expectedVerdict,
        synthetic: true,
      });
    }
    const invalidScenario = await executeTool("run_evaluation_scenario", {
      scenarioId: "not-a-real-scenario",
    });
    expect(invalidScenario.ok).toBe(false);
    if (!invalidScenario.ok) expect(invalidScenario.error.code).toBe("invalid_input");

    const markdown = await executeTool("generate_evaluation_report", {
      scenarioIds: ["verified-execution", "unsafe-tool"],
      format: "markdown",
    });
    expect(markdown.ok).toBe(true);
    if (markdown.ok) {
      const data = markdown.data as { format: string; scenarioCount: number; content: string; synthetic: boolean };
      expect(data.format).toBe("markdown");
      expect(data.scenarioCount).toBe(2);
      expect(data.synthetic).toBe(true);
      expect(data.content).toContain("# Agent Evaluation Lab report");
      expect(data.content).toContain("PASS");
      expect(data.content).toContain("FAIL");
    }
    const missing = await executeTool("generate_evaluation_report", {
      scenarioIds: ["verified-execution", "ghost"],
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error.code).toBe("not_found");
  });
});
