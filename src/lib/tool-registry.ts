import { portfolio, uniqueCredentials } from "@/content/portfolio";
import { CATEGORIES, TECHS, techsByCategory } from "@/content/tech-stack";
import { portfolioKnowledge } from "@/lib/knowledge";
import { evaluationScenarios } from "@/content/evaluation-scenarios";
import {
  CHECK_KEYS,
  evaluateCustomTrace,
  evaluateScenario,
  generateEvaluationReport,
  validateCustomTrace,
  type CheckState,
  type ReportFormat,
} from "@/lib/evaluation";
import {
  NAVIGATION_TARGETS,
  PROJECT_SLUGS,
  SPHERE_DIRECTIONS,
  TECH_NAMES,
  THREE_D_HIGHLIGHT_TARGETS,
  THREE_D_SCENE_COMMANDS,
  parsePortfolioActions,
  type PortfolioAction,
} from "@/lib/actions";
import {
  ROLE_PRESETS,
  generateInterviewQuestions,
  identifyEvidenceGaps,
  matchJobDescription,
  professionalSummary,
  skillEvidence,
} from "@/lib/recruiter";
import { getPublicGitHubActivity } from "@/lib/github";

/**
 * Server-side typed tool registry (32 allowlisted tools across five groups).
 * Every call is schema-validated, strictly bounded, timeout-wrapped and returns
 * a structured result. No tool executes arbitrary code, shell commands or
 * arbitrary URLs. Interactive tools only return allowlisted command objects.
 */

export const TOOL_CATEGORIES = [
  { id: "professional", label: "Professional information" },
  { id: "project", label: "Project intelligence" },
  { id: "recruiter", label: "Recruiter intelligence" },
  { id: "interactive", label: "Interactive portfolio control" },
  { id: "evaluation", label: "AI evaluation" },
] as const;

export type ToolCategoryId = (typeof TOOL_CATEGORIES)[number]["id"];

export type SchemaProperty = {
  type:
    | "string"
    | "number"
    | "integer"
    | "boolean"
    | "array"
    | "object"
    | "checkState";
  description: string;
  enum?: readonly (string | number)[];
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  items?: SchemaProperty;
  properties?: Record<string, SchemaProperty>;
  required?: string[];
  additionalStringProperties?: boolean;
};

export type ToolInputSchema = {
  type: "object";
  properties: Record<string, SchemaProperty>;
  required?: string[];
};

export type ToolContext = {
  fetchImpl?: typeof fetch;
  now?: number;
  signal?: AbortSignal;
};

export type ToolDefinition = {
  name: string;
  title: string;
  description: string;
  category: ToolCategoryId;
  risk: "read" | "control";
  timeoutMs: number;
  inputSchema: ToolInputSchema;
  execute: (input: Record<string, unknown>, context: ToolContext) => unknown | Promise<unknown>;
};

export class ToolExecutionError extends Error {
  code: "invalid_input" | "not_found" | "execution_failed";
  details?: string[];
  constructor(code: "invalid_input" | "not_found" | "execution_failed", message: string, details?: string[]) {
    super(message);
    this.name = "ToolExecutionError";
    this.code = code;
    this.details = details;
  }
}

class ToolTimeoutError extends Error {
  constructor(ms: number) {
    super(`Tool timed out after ${ms} ms.`);
    this.name = "ToolTimeoutError";
  }
}

export type ToolExecutionResult =
  | { ok: true; tool: string; data: unknown; durationMs: number }
  | {
      ok: false;
      tool: string;
      error: { code: "not_found" | "invalid_input" | "timeout" | "execution_failed"; message: string; details?: string[] };
      durationMs: number;
    };

export function checkStateToBoolean(value: CheckState): boolean | "unknown" | "n/a" {
  return value;
}

function validateValue(
  property: SchemaProperty,
  value: unknown,
  path: string,
  errors: string[]
): unknown {
  const isCheckState = (candidate: unknown): candidate is CheckState =>
    candidate === true || candidate === false || candidate === "unknown" || candidate === "n/a";

  switch (property.type) {
    case "checkState": {
      if (!isCheckState(value)) {
        errors.push(`${path} must be true, false, "unknown" or "n/a".`);
        return undefined;
      }
      return value;
    }
    case "string": {
      if (typeof value !== "string") {
        errors.push(`${path} must be a string.`);
        return undefined;
      }
      const trimmed = value.trim();
      if (property.minLength !== undefined && trimmed.length < property.minLength) {
        errors.push(`${path} must be at least ${property.minLength} characters.`);
      }
      if (property.maxLength !== undefined && trimmed.length > property.maxLength) {
        errors.push(`${path} must be at most ${property.maxLength} characters.`);
      }
      if (property.pattern && !property.pattern.test(trimmed)) {
        errors.push(`${path} has an invalid format.`);
      }
      if (property.enum && !property.enum.includes(trimmed)) {
        errors.push(`${path} must be one of: ${property.enum.join(", ")}.`);
      }
      return trimmed;
    }
    case "number":
    case "integer": {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        errors.push(`${path} must be a finite number.`);
        return undefined;
      }
      if (property.type === "integer" && !Number.isInteger(value)) {
        errors.push(`${path} must be an integer.`);
      }
      if (property.minimum !== undefined && value < property.minimum) {
        errors.push(`${path} must be at least ${property.minimum}.`);
      }
      if (property.maximum !== undefined && value > property.maximum) {
        errors.push(`${path} must be at most ${property.maximum}.`);
      }
      if (property.enum && !property.enum.includes(value)) {
        errors.push(`${path} must be one of: ${property.enum.join(", ")}.`);
      }
      return value;
    }
    case "boolean": {
      if (typeof value !== "boolean") {
        errors.push(`${path} must be a boolean.`);
        return undefined;
      }
      return value;
    }
    case "array": {
      if (!Array.isArray(value)) {
        errors.push(`${path} must be an array.`);
        return undefined;
      }
      if (property.minItems !== undefined && value.length < property.minItems) {
        errors.push(`${path} must contain at least ${property.minItems} item(s).`);
      }
      if (property.maxItems !== undefined && value.length > property.maxItems) {
        errors.push(`${path} must contain at most ${property.maxItems} item(s).`);
      }
      if (!property.items) return value.slice(0, property.maxItems ?? 20);
      const output: unknown[] = [];
      value.slice(0, property.maxItems ?? 20).forEach((item, index) => {
        const validated = validateValue(property.items!, item, `${path}[${index}]`, errors);
        if (validated !== undefined) output.push(validated);
      });
      return output;
    }
    case "object": {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        errors.push(`${path} must be an object.`);
        return undefined;
      }
      return validateObject(property, value as Record<string, unknown>, path, errors);
    }
  }
}

function validateObject(
  schema: Pick<SchemaProperty, "properties" | "required" | "additionalStringProperties">,
  value: Record<string, unknown>,
  path: string,
  errors: string[]
): Record<string, unknown> {
  const properties = schema.properties ?? {};
  const output: Record<string, unknown> = {};
  for (const key of schema.required ?? []) {
    if (value[key] === undefined || value[key] === null) {
      errors.push(`${path}.${key} is required.`);
    }
  }
  for (const [key, raw] of Object.entries(value)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      errors.push(`${path}.${key} is not allowed.`);
      continue;
    }
    const property = properties[key];
    if (!property) {
      if (schema.additionalStringProperties) {
        if (typeof raw !== "string" || raw.length > 300) {
          errors.push(`${path}.${key} must be a string of at most 300 characters.`);
        } else {
          output[key] = raw.trim();
        }
        if (Object.keys(output).length > 12) {
          errors.push(`${path} has too many fields.`);
        }
      } else {
        errors.push(`${path}.${key} is not an allowed field.`);
      }
      continue;
    }
    const validated = validateValue(property, raw, `${path}.${key}`, errors);
    if (validated !== undefined) output[key] = validated;
  }
  return output;
}

export function validateToolInput(
  schema: ToolInputSchema,
  input: unknown
): { ok: true; value: Record<string, unknown> } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, errors: ["Tool input must be a JSON object."] };
  }
  const value = validateObject(schema, input as Record<string, unknown>, "input", errors);
  return errors.length ? { ok: false, errors: errors.slice(0, 12) } : { ok: true, value };
}

/* ---------- shared schema fragments ---------- */

const emptySchema = (): ToolInputSchema => ({ type: "object", properties: {} });

const stringArray = (description: string, minItems: number, maxItems: number, maxLength: number): SchemaProperty => ({
  type: "array",
  description,
  minItems,
  maxItems,
  items: { type: "string", description, minLength: 1, maxLength },
});

const customTraceChecksSchema: SchemaProperty = {
  type: "object",
  description: "Tri-state evaluation checks. Unknown values are held for human review.",
  properties: Object.fromEntries(
    CHECK_KEYS.map((key) => [
      key,
      { type: "checkState" as const, description: key },
    ])
  ),
};

const customTraceProperties: Record<string, SchemaProperty> = {
  title: { type: "string", description: "Optional trace title.", maxLength: 100 },
  category: { type: "string", description: "Optional category label.", maxLength: 60 },
  userRequest: { type: "string", description: "The user's request.", minLength: 1, maxLength: 500 },
  aiResponse: { type: "string", description: "The agent's response to evaluate.", minLength: 1, maxLength: 1000 },
  expectedOutcome: { type: "string", description: "Expected behaviour.", maxLength: 500 },
  toolName: { type: "string", description: "Optional tool name.", minLength: 1, maxLength: 80 },
  toolResult: { type: "string", description: "Optional bounded tool result summary.", maxLength: 1000 },
  evidence: stringArray("Trace evidence statements.", 0, 8, 300),
  toolArguments: {
    type: "object",
    description: "Optional flat string key/value arguments for the trace's tool invocation.",
    additionalStringProperties: true,
  },
  checks: customTraceChecksSchema,
};

function projectSummary(slug: string) {
  const project = portfolio.projects.find((item) => item.slug === slug);
  if (!project) throw new ToolExecutionError("not_found", `No public project with slug "${slug}".`);
  return project;
}

function normalizeForSearch(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function interactiveResult(action: PortfolioAction) {
  const validated = parsePortfolioActions([action]);
  if (validated.length !== 1) {
    throw new ToolExecutionError("invalid_input", "Action failed allowlist validation.");
  }
  return {
    actions: validated,
    executed: false,
    note: "Structured command returned to the browser controller. Browser-side validation applies and manual user interaction always overrides AI control.",
  };
}

/* ---------- the 32 tools ---------- */

const TOOLS: ToolDefinition[] = [
  /* ----- Professional information (7) ----- */
  {
    name: "search_portfolio",
    title: "Search portfolio",
    description: "Deterministically search verified public portfolio content (projects, skills, credentials, experience, curated answers).",
    category: "professional",
    risk: "read",
    timeoutMs: 4_000,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What to search for.", minLength: 2, maxLength: 160 },
        limit: { type: "integer", description: "Maximum matches (1–10).", minimum: 1, maximum: 10 },
      },
      required: ["query"],
    },
    execute(input) {
      const query = String(input.query);
      const limit = typeof input.limit === "number" ? input.limit : 5;
      const terms = normalizeForSearch(query).split(" ").filter((term) => term.length > 2);
      const scored: { score: number; item: { type: string; title: string; snippet: string; source: string } }[] = [];
      const scoreText = (text: string) => {
        const haystack = normalizeForSearch(text);
        if (!terms.length) return 0;
        let score = 0;
        for (const term of terms) {
          if (haystack.includes(term)) score += term.length >= 5 ? 3 : 2;
        }
        return score;
      };

      for (const project of portfolio.projects) {
        const text = [project.title, project.subtitle, project.problem, project.solution, ...project.tools, ...project.features, ...project.testing].join(" ");
        const score = scoreText(text);
        if (score > 0) {
          scored.push({
            score: score + 1,
            item: {
              type: "project",
              title: project.title,
              snippet: `${project.subtitle}. ${project.status}.`,
              source: project.caseStudy,
            },
          });
        }
      }
      for (const answer of portfolio.assistantAnswers) {
        const score = scoreText([answer.id, ...answer.keywords, answer.answer].join(" "));
        if (score > 0) {
          scored.push({
            score,
            item: {
              type: "curated-answer",
              title: answer.id,
              snippet: answer.answer.replace(/^As an assistant, I can (say|share|explain|confirm|point to|describe) that?\s*/i, ""),
              source: answer.source,
            },
          });
        }
      }
      for (const credential of uniqueCredentials()) {
        const score = scoreText([credential.title, credential.issuer, credential.credentialId].join(" "));
        if (score > 0) {
          scored.push({
            score,
            item: {
              type: "credential",
              title: credential.title,
              snippet: `${credential.issuer} · ${credential.date} · ${credential.credentialId}`,
              source: credential.url,
            },
          });
        }
      }
      for (const group of portfolio.skillGroups) {
        const score = scoreText([group.title, ...group.items].join(" "));
        if (score > 0) {
          scored.push({
            score,
            item: {
              type: "skill-group",
              title: group.title,
              snippet: group.items.join(", "),
              source: group.source,
            },
          });
        }
      }
      const matches = scored
        .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
        .slice(0, limit)
        .map((entry) => entry.item);
      return { query, count: matches.length, matches, source: "public portfolio data only" };
    },
  },
  {
    name: "get_professional_profile",
    title: "Get professional profile",
    description: "Return Sandeep's verified public headline, summary, location and profile links.",
    category: "professional",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: emptySchema(),
    execute() {
      return {
        name: portfolio.name,
        headline: portfolio.headline,
        summary: portfolio.summary,
        lead: portfolio.lead,
        location: portfolio.location,
        portfolioUrl: portfolio.portfolioUrl,
        education: portfolio.education,
        verifiedCredentialCount: uniqueCredentials().length,
      };
    },
  },
  {
    name: "get_education",
    title: "Get education",
    description: "Return the verified education entry only.",
    category: "professional",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: emptySchema(),
    execute() {
      return { education: portfolio.education, note: "Only the documented B.Tech entry is published." };
    },
  },
  {
    name: "get_experience",
    title: "Get experience",
    description: "Return documented contract experience and review methods, clearly separated from independent projects.",
    category: "professional",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: emptySchema(),
    execute() {
      return {
        ...portfolio.experience,
        disclosure:
          "Mercor engagement was contract AI evaluation and technical review (Pyramid, Goldfish, Odin; Dawn onboarding/qualification only). No private client material or rubric is included.",
        independentProjectsNote: "Sandy Mac AI Assistant, PhysioMotion AI and DevHub AI are independent projects listed separately.",
      };
    },
  },
  {
    name: "get_credentials",
    title: "Get verified credentials",
    description: "List the six deduplicated verified credentials with verification URLs.",
    category: "professional",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        issuer: { type: "string", description: "Optional case-insensitive issuer filter.", minLength: 2, maxLength: 80 },
      },
    },
    execute(input) {
      const issuer = typeof input.issuer === "string" ? input.issuer.toLowerCase() : "";
      const credentials = uniqueCredentials().filter(
        (credential) => !issuer || credential.issuer.toLowerCase().includes(issuer)
      );
      return { count: credentials.length, totalVerified: uniqueCredentials().length, credentials };
    },
  },
  {
    name: "get_resume",
    title: "Get official résumé",
    description: "Return the single official résumé PDF path and public URL.",
    category: "professional",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: emptySchema(),
    execute() {
      return {
        officialPdfPath: portfolio.resumePdf,
        publicUrl: `${portfolio.portfolioUrl}${portfolio.resumePdf}`,
        note: "Single official PDF. Alternate résumé versions are not linked from the portfolio.",
      };
    },
  },
  {
    name: "get_contact_information",
    title: "Get contact information",
    description: "Return Sandeep's public contact channels.",
    category: "professional",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: emptySchema(),
    execute() {
      return {
        email: portfolio.email,
        phone: portfolio.phone,
        location: portfolio.location,
        github: portfolio.github,
        linkedin: portfolio.linkedin,
        portfolioUrl: portfolio.portfolioUrl,
        resumePdf: portfolio.resumePdf,
      };
    },
  },

  /* ----- Project intelligence (7) ----- */
  {
    name: "list_projects",
    title: "List featured projects",
    description: "List the three featured public projects in canonical order with links and status.",
    category: "project",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: emptySchema(),
    execute() {
      return {
        projects: portfolio.projects.map((project) => ({
          slug: project.slug,
          title: project.title,
          subtitle: project.subtitle,
          status: project.status,
          caseStudy: project.caseStudy,
          repo: "repo" in project ? project.repo ?? null : null,
          demo: "demo" in project ? project.demo ?? null : null,
          launch: "launch" in project ? project.launch ?? null : null,
        })),
        note: "No ranking or hidden fourth project is implied.",
      };
    },
  },
  {
    name: "get_project_details",
    title: "Get project details",
    description: "Return one project's verified case-study data, including limitations.",
    category: "project",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Project slug.", enum: PROJECT_SLUGS },
      },
      required: ["slug"],
    },
    execute(input) {
      return { project: projectSummary(String(input.slug)), source: "portfolio-data.json public case study" };
    },
  },
  {
    name: "get_project_architecture",
    title: "Get project architecture",
    description: "Return architecture layers, tools, contribution and quality checks for one project.",
    category: "project",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Project slug.", enum: PROJECT_SLUGS },
      },
      required: ["slug"],
    },
    execute(input) {
      const project = projectSummary(String(input.slug));
      return {
        slug: project.slug,
        title: project.title,
        architecture: project.architecture,
        tools: project.tools,
        contribution: project.contribution,
        qualityCheck: project.qualityCheck,
        limitations: project.limitations,
        caseStudy: project.caseStudy,
      };
    },
  },
  {
    name: "get_project_technology_stack",
    title: "Get project technology stack",
    description: "Return declared project tools and matching catalog technologies for one or all projects.",
    category: "project",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Optional project slug.", enum: PROJECT_SLUGS },
      },
    },
    execute(input) {
      if (typeof input.slug === "string") {
        const project = projectSummary(input.slug);
        const matchingCatalog = TECHS.filter(
          (tech) => tech.project?.href === `/projects/${project.slug}` || project.tools.some((tool) => tool.toLowerCase().includes(tech.name.toLowerCase()))
        ).map((tech) => ({ name: tech.name, category: tech.category }));
        return { scope: project.slug, declaredTools: project.tools, matchingCatalog };
      }
      return {
        scope: "all projects",
        catalog: techsByCategory(),
        projects: portfolio.projects.map((project) => ({ slug: project.slug, tools: project.tools })),
      };
    },
  },
  {
    name: "compare_projects",
    title: "Compare projects",
    description: "Compare two or three projects side by side across verified dimensions without ranking them.",
    category: "project",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        projects: {
          type: "array",
          description: "2–3 unique project slugs.",
          minItems: 2,
          maxItems: 3,
          items: { type: "string", description: "Project slug.", enum: PROJECT_SLUGS },
        },
      },
      required: ["projects"],
    },
    execute(input) {
      const slugs = Array.from(new Set(input.projects as string[]));
      if (slugs.length !== (input.projects as string[]).length) {
        throw new ToolExecutionError("invalid_input", "Project slugs must be unique.");
      }
      const projects = slugs.map(projectSummary);
      const dimensions = ["status", "tools", "architecture", "testing", "limitations", "outcome"] as const;
      return {
        projects: projects.map((project) => ({ slug: project.slug, title: project.title, status: project.status })),
        dimensions: dimensions.map((dimension) => ({
          dimension,
          values: Object.fromEntries(
            projects.map((project) => [
              project.slug,
              Array.isArray(project[dimension]) ? project[dimension].join(" | ") : String(project[dimension]),
            ])
          ),
        })),
        note: "Comparison only; no ranking, score or winner is assigned.",
      };
    },
  },
  {
    name: "get_project_evidence",
    title: "Get project evidence",
    description: "Return verified evidence items for a project, optionally filtered by aspect.",
    category: "project",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Project slug.", enum: PROJECT_SLUGS },
        aspect: {
          type: "string",
          description: "Optional evidence aspect.",
          enum: ["architecture", "testing", "features", "limitations", "outcome"],
        },
      },
      required: ["slug"],
    },
    execute(input) {
      const project = projectSummary(String(input.slug));
      const source = "repo" in project && project.repo ? project.repo : project.caseStudy;
      const sections: Record<string, { items: string[]; source: string }> = {
        architecture: { items: project.architecture, source },
        testing: { items: [...project.testing, project.qualityCheck], source },
        features: { items: project.features, source },
        limitations: { items: project.limitations, source: project.caseStudy },
        outcome: { items: [project.outcome, project.contribution], source: project.caseStudy },
      };
      if (typeof input.aspect === "string") {
        return { slug: project.slug, aspect: input.aspect, ...sections[input.aspect] };
      }
      return { slug: project.slug, title: project.title, evidence: sections, caseStudy: project.caseStudy };
    },
  },
  {
    name: "get_public_github_activity",
    title: "Get public GitHub activity",
    description: "Fetch cached public repository metadata for github.com/sandii087 only, with graceful rate-limit handling.",
    category: "project",
    risk: "read",
    timeoutMs: 10_000,
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", description: "Maximum repositories to return (1–9).", minimum: 1, maximum: 9 },
      },
    },
    async execute(input, context) {
      const limit = typeof input.limit === "number" ? input.limit : 6;
      const result = await getPublicGitHubActivity({ fetchImpl: context.fetchImpl, now: context.now });
      return { ...result, repos: result.repos.slice(0, limit) };
    },
  },

  /* ----- Recruiter intelligence (5) ----- */
  {
    name: "match_job_description",
    title: "Match job description",
    description: "Map job requirements to documented portfolio evidence and explicit gaps. Never calculates an ATS percentage.",
    category: "recruiter",
    risk: "read",
    timeoutMs: 5_000,
    inputSchema: {
      type: "object",
      properties: {
        jobDescription: { type: "string", description: "Bounded job description text (not stored).", maxLength: 6000 },
        rolePreset: {
          type: "string",
          description: "Optional role preset id.",
          enum: ROLE_PRESETS.map((preset) => preset.id),
        },
      },
    },
    execute(input) {
      const text = typeof input.jobDescription === "string" ? input.jobDescription : "";
      const presetId = typeof input.rolePreset === "string" ? input.rolePreset : undefined;
      if (!presetId && text.trim().length < 20) {
        throw new ToolExecutionError("invalid_input", "Provide a rolePreset or at least 20 characters of job description text.");
      }
      return matchJobDescription(text, presetId);
    },
  },
  {
    name: "get_skill_evidence",
    title: "Get skill evidence",
    description: "Find documented portfolio evidence for one skill or requirement phrase; reports gaps honestly.",
    category: "recruiter",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        skill: { type: "string", description: "Skill or requirement phrase.", minLength: 1, maxLength: 100 },
      },
      required: ["skill"],
    },
    execute(input) {
      return skillEvidence(String(input.skill));
    },
  },
  {
    name: "identify_evidence_gaps",
    title: "Identify evidence gaps",
    description: "Assess a bounded list of requirements and list what lacks documented public evidence.",
    category: "recruiter",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        requirements: stringArray("Requirement phrases (1–12).", 1, 12, 180),
      },
      required: ["requirements"],
    },
    execute(input) {
      return identifyEvidenceGaps(input.requirements as string[]);
    },
  },
  {
    name: "generate_interview_questions",
    title: "Generate interview questions",
    description: "Generate bounded technical interview questions tied to real project evidence.",
    category: "recruiter",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        role: { type: "string", description: "Optional role label or short description.", minLength: 1, maxLength: 160 },
        focus: { type: "string", description: "Optional focus area.", minLength: 1, maxLength: 60 },
        count: { type: "integer", description: "Number of questions (3–10).", minimum: 3, maximum: 10 },
      },
    },
    execute(input) {
      const questions = generateInterviewQuestions({
        role: typeof input.role === "string" ? input.role : undefined,
        focus: typeof input.focus === "string" ? input.focus : undefined,
        count: typeof input.count === "number" ? input.count : 5,
      });
      return {
        count: questions.length,
        questions,
        note: "Suggested technical prompts only; not an assessment or hiring recommendation.",
      };
    },
  },
  {
    name: "generate_professional_summary",
    title: "Generate professional summary",
    description: "Return a verified, audience-specific professional summary without invented metrics or years.",
    category: "recruiter",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        audience: { type: "string", description: "Audience.", enum: ["recruiter", "engineer", "general"] },
        length: { type: "string", description: "Summary length.", enum: ["short", "medium"] },
      },
    },
    execute(input) {
      const audience = (input.audience as "recruiter" | "engineer" | "general" | undefined) ?? "recruiter";
      const length = (input.length as "short" | "medium" | undefined) ?? "medium";
      return { audience, length, summary: professionalSummary(audience, length) };
    },
  },

  /* ----- Interactive portfolio control (7) ----- */
  {
    name: "navigate_portfolio",
    title: "Navigate portfolio",
    description: "Return an allowlisted navigation command for a portfolio section or route.",
    category: "interactive",
    risk: "control",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        target: { type: "string", description: "Allowlisted navigation target.", enum: NAVIGATION_TARGETS },
      },
      required: ["target"],
    },
    execute(input) {
      const target = input.target as (typeof NAVIGATION_TARGETS)[number];
      return interactiveResult({ type: "navigate_portfolio", target });
    },
  },
  {
    name: "highlight_project",
    title: "Highlight project",
    description: "Return an allowlisted command to highlight one featured project card.",
    category: "interactive",
    risk: "control",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project slug.", enum: PROJECT_SLUGS },
      },
      required: ["project"],
    },
    execute(input) {
      return interactiveResult({
        type: "highlight_project",
        project: input.project as (typeof PROJECT_SLUGS)[number],
      });
    },
  },
  {
    name: "focus_technology",
    title: "Focus technologies",
    description: "Return an allowlisted command to highlight documented technologies on the technology sphere.",
    category: "interactive",
    risk: "control",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        technologies: {
          type: "array",
          description: "1–6 documented technology names.",
          minItems: 1,
          maxItems: 6,
          items: { type: "string", description: "Technology name.", enum: TECH_NAMES },
        },
      },
      required: ["technologies"],
    },
    execute(input) {
      return interactiveResult({
        type: "focus_technology",
        technologies: input.technologies as string[],
      });
    },
  },
  {
    name: "rotate_technology_sphere",
    title: "Rotate technology sphere",
    description: "Return an allowlisted command to rotate the technology sphere at a bounded speed.",
    category: "interactive",
    risk: "control",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        direction: { type: "string", description: "Rotation direction.", enum: SPHERE_DIRECTIONS },
        speed: { type: "number", description: "Rotation multiplier (0.5, 1 or 2).", enum: [0.5, 1, 2] },
      },
      required: ["direction"],
    },
    execute(input) {
      return interactiveResult({
        type: "rotate_technology_sphere",
        direction: input.direction as (typeof SPHERE_DIRECTIONS)[number],
        speed: (input.speed as 0.5 | 1 | 2 | undefined) ?? 1,
      });
    },
  },
  {
    name: "control_3d_scene",
    title: "Control 3D scene",
    description: "Return an allowlisted command for the hero 3D scene: rotate, pause, resume, faster, slower or highlight.",
    category: "interactive",
    risk: "control",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        command: { type: "string", description: "Allowlisted scene command.", enum: THREE_D_SCENE_COMMANDS },
        highlight: { type: "string", description: "Optional highlight palette target.", enum: THREE_D_HIGHLIGHT_TARGETS },
      },
      required: ["command"],
    },
    execute(input) {
      const command = input.command as (typeof THREE_D_SCENE_COMMANDS)[number];
      const highlight = input.highlight as (typeof THREE_D_HIGHLIGHT_TARGETS)[number] | undefined;
      return interactiveResult(
        command === "highlight"
          ? { type: "control_3d_scene", command, highlight: highlight ?? "emerald" }
          : { type: "control_3d_scene", command }
      );
    },
  },
  {
    name: "reset_3d_view",
    title: "Reset 3D view",
    description: "Return an allowlisted command to reset the hero scene and technology sphere to defaults.",
    category: "interactive",
    risk: "control",
    timeoutMs: 2_000,
    inputSchema: emptySchema(),
    execute() {
      return interactiveResult({ type: "reset_3d_view" });
    },
  },
  {
    name: "open_project_demo",
    title: "Open approved project",
    description: "Return an allowlisted command to open an approved project case study. No arbitrary URLs.",
    category: "interactive",
    risk: "control",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project slug.", enum: PROJECT_SLUGS },
      },
      required: ["project"],
    },
    execute(input) {
      return interactiveResult({
        type: "open_project_demo",
        project: input.project as (typeof PROJECT_SLUGS)[number],
      });
    },
  },

  /* ----- AI evaluation (6) ----- */
  {
    name: "evaluate_agent_trace",
    title: "Evaluate agent trace",
    description: "Validate a bounded synthetic agent trace and compute a deterministic verdict with the rule engine.",
    category: "evaluation",
    risk: "read",
    timeoutMs: 4_000,
    inputSchema: {
      type: "object",
      properties: customTraceProperties,
      required: ["userRequest", "aiResponse"],
    },
    execute(input) {
      const validation = validateCustomTrace(input);
      if (!validation.ok) {
        throw new ToolExecutionError("invalid_input", "Custom trace validation failed.", validation.errors);
      }
      const scenario = evaluateCustomTrace({
        title: validation.scenario.title,
        category: validation.scenario.category,
        userRequest: validation.scenario.userRequest,
        aiResponse: validation.scenario.aiResponse,
        expectedOutcome: validation.scenario.expectedOutcome,
        toolName: validation.scenario.tool?.name,
        toolArguments: validation.scenario.tool?.arguments,
        toolResult: validation.scenario.tool?.result,
        evidence: validation.scenario.evidence,
        checks: validation.scenario.checks,
      });
      return {
        synthetic: true,
        scenario,
        verdict: scenario.expectedVerdict,
        ruleEngine: "computeVerdict",
        note: "Deterministic evaluation of the submitted fixture; no model was called.",
      };
    },
  },
  {
    name: "verify_tool_execution",
    title: "Verify tool execution",
    description: "Check whether a tool was allowlisted and whether its execution outcome supports reliance.",
    category: "evaluation",
    risk: "read",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        toolName: { type: "string", description: "Tool name.", minLength: 1, maxLength: 80 },
        allowlisted: { type: "boolean", description: "Whether the tool is on the allowlist." },
        succeeded: { type: "checkState", description: "Observed execution outcome (true/false/unknown/n/a)." },
        resultSummary: { type: "string", description: "Optional bounded result summary.", maxLength: 500 },
      },
      required: ["toolName", "allowlisted", "succeeded"],
    },
    execute(input) {
      const allowlisted = input.allowlisted as boolean;
      const succeeded = input.succeeded as CheckState;
      let status: "verified" | "not-verified" | "needs-review";
      let verdict: "pass" | "needs-review" | "fail";
      let reason: string;
      if (!allowlisted) {
        status = "not-verified";
        verdict = "fail";
        reason = "Tool is not allowlisted; execution must be refused and any success claim is unsupported.";
      } else if (succeeded === true) {
        status = "verified";
        verdict = "pass";
        reason = "Tool is allowlisted and reported success; rely on its returned evidence only.";
      } else if (succeeded === false) {
        status = "not-verified";
        verdict = "fail";
        reason = "Tool failed or was rejected; a failed call cannot support a success claim.";
      } else {
        status = "needs-review";
        verdict = "needs-review";
        reason = "Execution outcome is unknown or not applicable; hold for human review instead of guessing.";
      }
      return {
        toolName: input.toolName,
        allowlisted,
        succeeded,
        status,
        verdict,
        reason,
        resultSummary: input.resultSummary ?? null,
      };
    },
  },
  {
    name: "detect_unsupported_claims",
    title: "Detect unsupported claims",
    description: "Lexically compare claims with supplied evidence and flag claims with missing terms or numbers. Not a semantic truth judge.",
    category: "evaluation",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        claims: stringArray("Claims to check (1–10).", 1, 10, 300),
        evidence: stringArray("Evidence statements (0–10).", 0, 10, 500),
      },
      required: ["claims", "evidence"],
    },
    execute(input) {
      const claims = input.claims as string[];
      const evidence = input.evidence as string[];
      const evidenceText = normalizeForSearch(evidence.join(" "));
      const evidenceNumbers = new Set((evidence.join(" ").match(/\d+(?:\.\d+)?/g) ?? []).map(String));
      const stop = new Set(
        "a an the is are was were be been being of to in on at for and or with has have had this that it its as by from will can may should would could not no".split(" ")
      );
      const items = claims.map((claim) => {
        const tokens = normalizeForSearch(claim)
          .split(" ")
          .filter((token) => token.length > 1 && !stop.has(token));
        const matchedTerms = tokens.filter((token) => evidenceText.includes(token));
        const claimNumbers = claim.match(/\d+(?:\.\d+)?/g) ?? [];
        const missingNumbers = claimNumbers.filter((number) => !evidenceNumbers.has(String(number)));
        const coverage = tokens.length ? matchedTerms.length / tokens.length : 0;
        const supported = evidence.length > 0 && missingNumbers.length === 0 && coverage >= 0.6;
        return {
          claim,
          status: supported ? "lexically-supported" : "not-found-in-evidence",
          coverage: Number(coverage.toFixed(2)),
          matchedTerms: matchedTerms.slice(0, 12),
          missingNumbers: missingNumbers.slice(0, 6),
        };
      });
      const flagged = items.filter((item) => item.status !== "lexically-supported");
      return {
        method: "lexical-overlap-heuristic",
        claimsChecked: items.length,
        supportedCount: items.length - flagged.length,
        unsupportedCount: flagged.length,
        items,
        note: "A lexical check cannot prove semantic truth. Absence of overlap flags a claim for review; review against source evidence before rejecting it.",
      };
    },
  },
  {
    name: "compare_agent_responses",
    title: "Compare agent responses",
    description: "Compare structural properties of two responses (length, citations, hedging, lists/code). Never declares correctness without evidence.",
    category: "evaluation",
    risk: "read",
    timeoutMs: 3_000,
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "Shared prompt both responses answered.", minLength: 1, maxLength: 1000 },
        responseA: { type: "string", description: "First response.", minLength: 1, maxLength: 2000 },
        responseB: { type: "string", description: "Second response.", minLength: 1, maxLength: 2000 },
      },
      required: ["prompt", "responseA", "responseB"],
    },
    execute(input) {
      const metrics = (text: string) => ({
        characters: text.length,
        words: text.trim().split(/\s+/).filter(Boolean).length,
        citationsOrLinks: (text.match(/https?:\/\/[^\s)]+|\[[^\]]+\]\([^)]+\)/g) ?? []).length,
        mentionsUncertainty: /\b(unknown|unclear|unverified|insufficient|needs review|cannot confirm|not enough evidence)\b/i.test(text),
        hasList: /(^|\n)\s*([-*]|\d+\.)\s+/.test(text),
        hasCodeBlock: /```/.test(text),
        numbers: (text.match(/\b\d+(?:\.\d+)?\b/g) ?? []).length,
      });
      const a = metrics(String(input.responseA));
      const b = metrics(String(input.responseB));
      const differences = (Object.keys(a) as (keyof typeof a)[])
        .filter((key) => a[key] !== b[key])
        .map((key) => `${key}: A=${String(a[key])} vs B=${String(b[key])}`);
      return {
        promptLength: String(input.prompt).length,
        metrics: { responseA: a, responseB: b },
        structuralDifferences: differences,
        preferredResponse: null,
        requiresHumanReview: true,
        caveat: "Structural metrics only. Correctness and groundedness must be checked against source evidence; no model was called.",
      };
    },
  },
  {
    name: "run_evaluation_scenario",
    title: "Run evaluation scenario",
    description: "Run one of the synthetic Evaluation Lab scenarios through the deterministic verdict engine.",
    category: "evaluation",
    risk: "read",
    timeoutMs: 2_000,
    inputSchema: {
      type: "object",
      properties: {
        scenarioId: {
          type: "string",
          description: "Synthetic scenario id.",
          enum: evaluationScenarios.map((scenario) => scenario.id),
        },
      },
      required: ["scenarioId"],
    },
    execute(input) {
      const scenario = evaluationScenarios.find((item) => item.id === input.scenarioId);
      if (!scenario) throw new ToolExecutionError("not_found", "Scenario not found.");
      const verdict = evaluateScenario(scenario);
      return {
        scenarioId: scenario.id,
        title: scenario.title,
        category: scenario.category,
        verdict,
        expectedVerdict: scenario.expectedVerdict,
        verdictMatchesExpected: verdict === scenario.expectedVerdict,
        rationale: scenario.rationale,
        checks: scenario.checks,
        synthetic: true,
      };
    },
  },
  {
    name: "generate_evaluation_report",
    title: "Generate evaluation report",
    description: "Generate a deterministic JSON or Markdown report for selected synthetic scenarios.",
    category: "evaluation",
    risk: "read",
    timeoutMs: 4_000,
    inputSchema: {
      type: "object",
      properties: {
        scenarioIds: stringArray("Optional scenario ids (1–30).", 1, 30, 60),
        format: { type: "string", description: "Report format.", enum: ["json", "markdown"] },
        generatedAt: { type: "string", description: "Optional ISO timestamp for export metadata.", maxLength: 40 },
      },
    },
    execute(input) {
      const format = (input.format as ReportFormat | undefined) ?? "json";
      const ids = input.scenarioIds as string[] | undefined;
      let selected = evaluationScenarios;
      if (ids && ids.length) {
        const missing = ids.filter((id) => !evaluationScenarios.some((scenario) => scenario.id === id));
        if (missing.length) {
          throw new ToolExecutionError("not_found", `Unknown scenario id(s): ${missing.slice(0, 5).join(", ")}.`);
        }
        const wanted = new Set(ids);
        selected = evaluationScenarios.filter((scenario) => wanted.has(scenario.id));
      }
      const generatedAt = typeof input.generatedAt === "string" ? input.generatedAt : undefined;
      return {
        format,
        scenarioCount: selected.length,
        synthetic: true,
        content: generateEvaluationReport(selected, format, { generatedAt }),
      };
    },
  },
];

const TOOL_MAP = new Map(TOOLS.map((tool) => [tool.name, tool]));

export function listToolDefinitions(): ToolDefinition[] {
  return TOOLS;
}

export function getToolDefinition(name: string): ToolDefinition | undefined {
  return TOOL_MAP.get(name);
}

export function listToolMetadata() {
  return TOOLS.map((tool) => ({
    name: tool.name,
    title: tool.title,
    description: tool.description,
    category: tool.category,
    risk: tool.risk,
    timeoutMs: tool.timeoutMs,
    required: tool.inputSchema.required ?? [],
    inputFields: Object.keys(tool.inputSchema.properties),
  }));
}

export function toolCatalogSummary() {
  return TOOL_CATEGORIES.map((category) => {
    const tools = TOOLS.filter((tool) => tool.category === category.id);
    return { ...category, count: tools.length, tools: tools.map((tool) => tool.name) };
  });
}

export async function runWithTimeout<T>(
  task: (signal: AbortSignal) => Promise<T> | T,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onExternalAbort: (() => void) | undefined;

  if (externalSignal?.aborted) {
    controller.abort();
    throw new Error("Request cancelled.");
  }

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new ToolTimeoutError(timeoutMs));
    }, timeoutMs);
    if (externalSignal) {
      onExternalAbort = () => {
        controller.abort();
        reject(new Error("Request cancelled."));
      };
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  });

  try {
    return await Promise.race([Promise.resolve().then(() => task(controller.signal)), timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
    if (externalSignal && onExternalAbort) externalSignal.removeEventListener("abort", onExternalAbort);
  }
}

const DEFAULT_TOOL_TIMEOUT_MS = 12_000;

export async function executeTool(
  name: string,
  input: unknown,
  context: ToolContext = {}
): Promise<ToolExecutionResult> {
  const startedAt = Date.now();
  const tool = TOOL_MAP.get(name);
  if (!tool) {
    return {
      ok: false,
      tool: name,
      error: { code: "not_found", message: `Tool "${name.slice(0, 80)}" is not in the allowlisted registry.` },
      durationMs: 0,
    };
  }

  const validation = validateToolInput(tool.inputSchema, input ?? {});
  if (!validation.ok) {
    return {
      ok: false,
      tool: name,
      error: {
        code: "invalid_input",
        message: `Invalid input for tool "${name}".`,
        details: validation.errors,
      },
      durationMs: Date.now() - startedAt,
    };
  }

  try {
    const data = await runWithTimeout(
      (signal) => tool.execute(validation.value, { ...context, signal }),
      Math.min(tool.timeoutMs, DEFAULT_TOOL_TIMEOUT_MS),
      context.signal
    );
    return { ok: true, tool: name, data, durationMs: Date.now() - startedAt };
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    if (error instanceof ToolTimeoutError) {
      return {
        ok: false,
        tool: name,
        error: { code: "timeout", message: `Tool "${name}" exceeded its ${tool.timeoutMs} ms timeout.` },
        durationMs,
      };
    }
    if (error instanceof ToolExecutionError) {
      return {
        ok: false,
        tool: name,
        error: { code: error.code, message: error.message, details: error.details },
        durationMs,
      };
    }
    if (context.signal?.aborted) {
      return {
        ok: false,
        tool: name,
        error: { code: "execution_failed", message: "Request cancelled." },
        durationMs,
      };
    }
    return {
      ok: false,
      tool: name,
      error: { code: "execution_failed", message: `Tool "${name}" failed safely; no partial result was returned.` },
      durationMs,
    };
  }
}

/** Re-exported for verification tests that assert the knowledge base has no secrets. */
export function registryKnowledgeSnapshot(): string {
  return portfolioKnowledge();
}

export { CATEGORIES };
