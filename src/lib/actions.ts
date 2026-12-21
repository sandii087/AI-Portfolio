import { TECHS } from "@/content/tech-stack";
import { portfolio } from "@/content/portfolio";

/**
 * Structured, allowlisted portfolio controller commands.
 * Model output is never treated as executable code: only these shapes can be
 * dispatched, and the browser re-validates every command before running it.
 */

export const NAVIGATION_TARGETS = [
  "about",
  "work",
  "projects",
  "stack",
  "current",
  "credentials",
  "skills",
  "contact",
  "/lab",
  "/recruiter",
  "/projects/sandy-mac-ai-assistant",
  "/projects/physiomotion-ai",
  "/projects/devhub-ai",
] as const;

export type NavigationTarget = (typeof NAVIGATION_TARGETS)[number];

export const PROJECT_SLUGS = [
  "sandy-mac-ai-assistant",
  "physiomotion-ai",
  "devhub-ai",
] as const;

export type ProjectSlug = (typeof PROJECT_SLUGS)[number];

export const THREE_D_SCENE_COMMANDS = [
  "rotate",
  "pause",
  "resume",
  "faster",
  "slower",
  "highlight",
] as const;

export type ThreeDSceneCommand = (typeof THREE_D_SCENE_COMMANDS)[number];

export const THREE_D_HIGHLIGHT_TARGETS = ["emerald", "teal", "amber", "sky"] as const;
export type ThreeDHighlightTarget = (typeof THREE_D_HIGHLIGHT_TARGETS)[number];

export const SPHERE_DIRECTIONS = ["left", "right", "up", "down"] as const;
export type SphereDirection = (typeof SPHERE_DIRECTIONS)[number];

export const TECH_NAMES = TECHS.map((tech) => tech.name);
const TECH_NAME_SET = new Set(TECH_NAMES);

export type PortfolioAction =
  | { type: "navigate_portfolio"; target: NavigationTarget }
  | { type: "highlight_project"; project: ProjectSlug }
  | { type: "focus_technology"; technologies: string[] }
  | {
      type: "rotate_technology_sphere";
      direction: SphereDirection;
      speed: 0.5 | 1 | 2;
    }
  | {
      type: "control_3d_scene";
      command: ThreeDSceneCommand;
      highlight?: ThreeDHighlightTarget;
      target?: "sphere";
    }
  | { type: "reset_3d_view" }
  | { type: "open_project_demo"; project: ProjectSlug };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (list as readonly string[]).includes(value);

/** Validates an untrusted value into zero or more allowlisted actions. */
export function parsePortfolioActions(input: unknown): PortfolioAction[] {
  if (!Array.isArray(input)) return [];
  const actions: PortfolioAction[] = [];
  for (const raw of input.slice(0, 6)) {
    if (!isRecord(raw) || typeof raw.type !== "string") continue;
    switch (raw.type) {
      case "navigate_portfolio": {
        if (isOneOf(NAVIGATION_TARGETS, raw.target)) {
          actions.push({ type: "navigate_portfolio", target: raw.target });
        }
        break;
      }
      case "highlight_project": {
        if (isOneOf(PROJECT_SLUGS, raw.project)) {
          actions.push({ type: "highlight_project", project: raw.project });
        }
        break;
      }
      case "focus_technology": {
        if (!Array.isArray(raw.technologies)) break;
        const technologies = Array.from(
          new Set(
            raw.technologies.filter(
              (name): name is string => typeof name === "string" && TECH_NAME_SET.has(name)
            )
          )
        ).slice(0, 6);
        if (technologies.length > 0) {
          actions.push({ type: "focus_technology", technologies });
        }
        break;
      }
      case "rotate_technology_sphere": {
        const direction = isOneOf(SPHERE_DIRECTIONS, raw.direction) ? raw.direction : "right";
        const speed = raw.speed === 0.5 || raw.speed === 2 ? raw.speed : 1;
        actions.push({ type: "rotate_technology_sphere", direction, speed });
        break;
      }
      case "control_3d_scene": {
        if (!isOneOf(THREE_D_SCENE_COMMANDS, raw.command)) break;
        const target = raw.target === "sphere" && (raw.command === "pause" || raw.command === "resume") ? "sphere" as const : undefined;
        if (raw.command === "highlight") {
          const highlight = isOneOf(THREE_D_HIGHLIGHT_TARGETS, raw.highlight)
            ? raw.highlight
            : "emerald";
          actions.push({ type: "control_3d_scene", command: "highlight", highlight });
        } else {
          actions.push({
            type: "control_3d_scene",
            command: raw.command,
            ...(target ? { target } : {}),
          });
        }
        break;
      }
      case "reset_3d_view":
        actions.push({ type: "reset_3d_view" });
        break;
      case "open_project_demo": {
        if (isOneOf(PROJECT_SLUGS, raw.project)) {
          actions.push({ type: "open_project_demo", project: raw.project });
        }
        break;
      }
      default:
        break;
    }
    if (actions.length >= 4) break;
  }
  return actions;
}

const TECH_ALIASES: Record<string, string> = {
  nextjs: "Next.js",
  "next js": "Next.js",
  reactjs: "React",
  "react js": "React",
  "react three fiber": "React Three Fiber",
  r3f: "React Three Fiber",
  "three js": "Three.js",
  threejs: "Three.js",
  node: "Node.js",
  nodejs: "Node.js",
  "node js": "Node.js",
  postgres: "PostgreSQL",
  postgresql: "PostgreSQL",
  tailwind: "Tailwind CSS",
  "tailwind css": "Tailwind CSS",
  js: "JavaScript",
  javascript: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  python: "Python",
  fastapi: "FastAPI",
  sqlalchemy: "SQLAlchemy",
  sqlite: "SQLite",
  supabase: "Supabase",
  mcp: "Model Context Protocol (MCP)",
  "model context protocol": "Model Context Protocol (MCP)",
  a2a: "Agent2Agent (A2A)",
  agent2agent: "Agent2Agent (A2A)",
  rival: "Rival",
  gemini: "Gemini API",
  electron: "Electron",
  docker: "Docker",
  playwright: "Playwright",
  vitest: "Vitest",
  pytest: "pytest",
  rest: "REST APIs",
  "rest apis": "REST APIs",
  "rest api": "REST APIs",
  "github actions": "GitHub Actions",
  framer: "Framer Motion",
  "framer motion": "Framer Motion",
  sql: "SQL",
  git: "Git",
  github: "GitHub",
  vercel: "Vercel",
  render: "Render",
};

const CATEGORY_FOCUS: { pattern: RegExp; technologies: string[] }[] = [
  {
    pattern: /\b(ai evaluation|evaluation tools?|agent evaluation|evaluation skills?)\b/,
    technologies: ["AI Evaluation", "Prompt Engineering", "Playwright", "Vitest", "Unit Testing", "Quality Assurance"],
  },
  {
    pattern: /\b(physiomotion|physio)\b/,
    technologies: ["Next.js", "React", "TypeScript", "Three.js", "React Three Fiber", "Supabase"],
  },
  {
    pattern: /\b(devhub)\b/,
    technologies: ["FastAPI", "PostgreSQL", "React", "TypeScript", "SQLAlchemy", "Docker"],
  },
  {
    pattern: /\b(sandy|desktop app)\b/,
    technologies: ["Electron", "JavaScript", "Node.js", "Tool Calling", "AI Agents"],
  },
  {
    pattern: /\b(ai engineering|ai skills?|agentic|ai agents?|agent skills?)\b/,
    technologies: ["Python", "TypeScript", "FastAPI", "Next.js", "AI Agents", "Tool Calling"],
  },
  {
    pattern: /\b(backend|back end|api development|server)\b/,
    technologies: ["Python", "FastAPI", "Node.js", "PostgreSQL", "REST APIs", "SQLAlchemy"],
  },
  {
    pattern: /\b(frontend|front end|ui engineering)\b/,
    technologies: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Three.js", "React Three Fiber"],
  },
  {
    pattern: /\b(testing|quality assurance|qa|automation testing)\b/,
    technologies: ["Vitest", "Playwright", "pytest", "Unit Testing", "Quality Assurance", "API Testing"],
  },
  {
    pattern: /\b(databases?|sql|data)\b/,
    technologies: ["PostgreSQL", "Supabase", "SQLite", "SQL", "SQLAlchemy"],
  },
  {
    pattern: /\b(cloud|deployment|devops|ci\/cd)\b/,
    technologies: ["Docker", "GitHub Actions", "Vercel", "Render", "Git"],
  },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchExplicitTechnologies(query: string): string[] {
  const normalized = query.toLowerCase();
  const found: { name: string; index: number }[] = [];
  for (const tech of TECH_NAMES) {
    // Avoid single-letter or accidental substring hits by requiring word boundaries.
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(tech.toLowerCase())}([^a-z0-9]|$)`, "i");
    const match = pattern.exec(normalized);
    if (match) found.push({ name: tech, index: match.index });
  }
  for (const [alias, canonical] of Object.entries(TECH_ALIASES)) {
    if (!TECH_NAME_SET.has(canonical)) continue;
    if (found.some((item) => item.name === canonical)) continue;
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(alias)}([^a-z0-9]|$)`, "i");
    const match = pattern.exec(normalized);
    if (match) found.push({ name: canonical, index: match.index });
  }
  found.sort((a, b) => a.index - b.index);
  return Array.from(new Set(found.map((item) => item.name))).slice(0, 6);
}

function projectFromQuery(query: string): ProjectSlug | null {
  if (/\bsandy\b/.test(query)) return "sandy-mac-ai-assistant";
  if (/\bphysiomotion\b|\bphysio\b/.test(query)) return "physiomotion-ai";
  if (/\bdevhub\b/.test(query)) return "devhub-ai";
  return null;
}

/**
 * Deterministic intent router for portfolio interactions. It only recognizes
 * explicit, allowlisted commands; ordinary questions produce no actions.
 */
export function derivePortfolioActions(question: string): PortfolioAction[] {
  const q = question.toLowerCase().replace(/\s+/g, " ").trim();
  if (!q) return [];
  const actions: PortfolioAction[] = [];
  const push = (action: PortfolioAction) => {
    if (actions.length < 4) actions.push(action);
  };

  if (/\b(reset|restore|default)\b.*\b(3d|scene|view|sphere)\b|\breset view\b/.test(q)) {
    push({ type: "reset_3d_view" });
  }

  if (
    /\b(3d|hero scene|particle scene)\b/.test(q) ||
    /\b(rotate|pause|resume)\b.*\b(scene|canvas)\b/.test(q)
  ) {
    if (/\bpause\b/.test(q)) push({ type: "control_3d_scene", command: "pause" });
    if (/\bresume\b|\bplay\b/.test(q)) push({ type: "control_3d_scene", command: "resume" });
    if (/\brotate\b/.test(q)) push({ type: "control_3d_scene", command: "rotate" });
    if (/\bfaster\b|\bspeed up\b/.test(q)) push({ type: "control_3d_scene", command: "faster" });
    if (/\bslower\b|\bslow down\b/.test(q)) push({ type: "control_3d_scene", command: "slower" });
    if (/\bhighlight\b/.test(q)) {
      const target = /\bamber\b/.test(q)
        ? "amber"
        : /\bsky\b|\bblue\b/.test(q)
          ? "sky"
          : /\bteal\b/.test(q)
            ? "teal"
            : "emerald";
      push({ type: "control_3d_scene", command: "highlight", highlight: target });
    }
  }

  if (/\b(technology sphere|tech sphere|sphere)\b/.test(q) && /\b(rotate|spin|turn)\b/.test(q)) {
    const direction: SphereDirection = /\bleft\b/.test(q)
      ? "left"
      : /\bup\b/.test(q)
        ? "up"
        : /\bdown\b/.test(q)
          ? "down"
          : "right";
    const speed: 0.5 | 1 | 2 = /\b(faster|quick|fast)\b/.test(q)
      ? 2
      : /\b(slow|slowly)\b/.test(q)
        ? 0.5
        : 1;
    push({ type: "rotate_technology_sphere", direction, speed });
  }

  if (/\b(pause|stop)\b.*\bsphere\b/.test(q) || /\bsphere\b.*\b(pause|stop)\b/.test(q)) {
    // Target the technology sphere explicitly so the hero scene is not affected.
    push({ type: "control_3d_scene", command: "pause", target: "sphere" });
  }
  if (/\b(resume|continue)\b.*\bsphere\b/.test(q) || /\bsphere\b.*\b(resume|continue)\b/.test(q)) {
    push({ type: "control_3d_scene", command: "resume", target: "sphere" });
  }

  if (
    /\b(show|highlight|focus|display|explain)\b/.test(q) &&
    /\b(skills?|technolog|stack|tools?|sphere|tech)\b/.test(q)
  ) {
    const explicit = matchExplicitTechnologies(q);
    if (explicit.length > 0) {
      push({ type: "focus_technology", technologies: explicit });
    } else {
      const category = CATEGORY_FOCUS.find((entry) => entry.pattern.test(q));
      if (category) push({ type: "focus_technology", technologies: category.technologies });
    }
  } else if (
    /\b(highlight|focus on)\b/.test(q) &&
    matchExplicitTechnologies(q).length > 0
  ) {
    push({ type: "focus_technology", technologies: matchExplicitTechnologies(q) });
  }

  const project = projectFromQuery(q);
  if (project) {
    if (/\b(open|launch|view)\b.*\b(case study|project|assistant|app)?\b/.test(q) && /\b(open|launch)\b/.test(q)) {
      push({ type: "open_project_demo", project });
    } else if (/\b(show|highlight|focus|feature|present)\b/.test(q) && !/\b(technolog|stack|architecture|skills?)\b/.test(q)) {
      push({ type: "highlight_project", project });
    }
  }

  const navTargets: { pattern: RegExp; target: NavigationTarget }[] = [
    { pattern: /\b(recruiter|recruiting|job match|job description)\b/, target: "/recruiter" },
    { pattern: /\b(evaluation lab|interactive lab|agent lab)\b|\bopen (the )?lab\b/, target: "/lab" },
    { pattern: /\b(projects section|featured projects|go to projects)\b/, target: "projects" },
    { pattern: /\b(about section|go to about)\b/, target: "about" },
    { pattern: /\b(work experience|experience section|go to experience)\b/, target: "work" },
    { pattern: /\b(contact section|go to contact|contact form)\b/, target: "contact" },
    { pattern: /\b(credentials section|go to credentials)\b/, target: "credentials" },
    { pattern: /\b(skills section|education section)\b/, target: "skills" },
    { pattern: /\b(stack section|technology section)\b/, target: "stack" },
    { pattern: /\b(current work|go to current)\b/, target: "current" },
  ];
  if (/\b(go to|open|take me to|show me the|navigate to|scroll to)\b/.test(q)) {
    for (const nav of navTargets) {
      if (nav.pattern.test(q)) {
        push({ type: "navigate_portfolio", target: nav.target });
        break;
      }
    }
  }

  return parsePortfolioActions(actions);
}

export const PORTFOLIO_ACTION_DESCRIPTION =
  "Allowlisted actions only: navigate_portfolio, highlight_project, focus_technology, rotate_technology_sphere, control_3d_scene, reset_3d_view, open_project_demo. Manual user interaction always overrides AI control; no arbitrary JavaScript or URLs.";

export function actionSummary(action: PortfolioAction): string {
  switch (action.type) {
    case "navigate_portfolio":
      return `Navigate to ${action.target}`;
    case "highlight_project": {
      const project = portfolio.projects.find((item) => item.slug === action.project);
      return `Highlight ${project?.title ?? action.project}`;
    }
    case "focus_technology":
      return `Highlight ${action.technologies.join(", ")}`;
    case "rotate_technology_sphere":
      return `Rotate technology sphere ${action.direction} at ${action.speed}×`;
    case "control_3d_scene":
      return `${action.target === "sphere" ? "Technology sphere" : "3D scene"}: ${action.command}${
        action.highlight ? ` (${action.highlight})` : ""
      }`;
    case "reset_3d_view":
      return "Reset 3D view";
    case "open_project_demo":
      return `Open approved project: ${action.project}`;
  }
}
