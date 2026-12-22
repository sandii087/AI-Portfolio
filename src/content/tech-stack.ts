/**
 * Single shared data source for the technology sphere and the categorized list.
 * Every entry is backed by the official résumé, a case study or project source.
 */

export type Tech = {
  name: string;
  category: Category;
  usage: string;
  project?: { label: string; href: string };
};

export type Category =
  | "Languages"
  | "Frontend"
  | "Backend"
  | "Databases"
  | "AI & Agents"
  | "Developer Tools"
  | "Cloud & Deployment"
  | "Testing"
  | "Design";

export const CATEGORIES: Category[] = [
  "Languages",
  "Frontend",
  "Backend",
  "Databases",
  "AI & Agents",
  "Developer Tools",
  "Cloud & Deployment",
  "Testing",
  "Design",
];

const DEVHUB = { label: "DevHub AI", href: "/projects/devhub-ai" };
const SANDY = { label: "Sandy Mac AI Assistant", href: "/projects/sandy-mac-ai-assistant" };
const PHYSIO = { label: "PhysioMotion AI", href: "/projects/physiomotion-ai" };

export const TECHS: Tech[] = [
  // Languages
  { name: "Python", category: "Languages", usage: "DevHub AI backend, evaluation scripts and automation tooling.", project: DEVHUB },
  { name: "JavaScript", category: "Languages", usage: "DevHub AI frontend, Sandy Mac assistant and web interfaces.", project: SANDY },
  { name: "TypeScript", category: "Languages", usage: "PhysioMotion AI, DevHub AI frontend and this portfolio.", project: PHYSIO },
  { name: "SQL", category: "Languages", usage: "Relational schema and query work in DevHub AI; IBM SQL credential.", project: DEVHUB },
  { name: "HTML", category: "Languages", usage: "Semantic markup for web interfaces across the portfolio and projects." },
  { name: "CSS", category: "Languages", usage: "Responsive styling across web interfaces, including Tailwind in this portfolio." },

  // Frontend
  { name: "React", category: "Frontend", usage: "Component architecture in DevHub AI and PhysioMotion AI.", project: PHYSIO },
  { name: "Next.js", category: "Frontend", usage: "App-router frontends for PhysioMotion AI and this portfolio.", project: PHYSIO },
  { name: "Tailwind CSS", category: "Frontend", usage: "Utility-first styling in the portfolio and project UIs." },
  { name: "Three.js", category: "Frontend", usage: "3D hero scene and technology visualisation on this site." },
  { name: "React Three Fiber", category: "Frontend", usage: "Declarative Three.js scenes in the hero." },
  { name: "Framer Motion", category: "Frontend", usage: "Page transitions and scroll reveals across this portfolio." },

  // Backend
  { name: "Node.js", category: "Backend", usage: "Sandy Mac assistant runtime and portfolio build/test tooling.", project: SANDY },
  { name: "FastAPI", category: "Backend", usage: "Python API layer for the DevHub AI application.", project: DEVHUB },
  { name: "REST APIs", category: "Backend", usage: "Core capability across all projects; documented OpenAPI routes.", project: DEVHUB },
  { name: "SQLAlchemy", category: "Backend", usage: "ORM models and migrations in the DevHub backend.", project: DEVHUB },

  // Databases
  { name: "PostgreSQL", category: "Databases", usage: "Primary relational store for DevHub AI.", project: DEVHUB },
  { name: "Supabase", category: "Databases", usage: "Auth and row-level-security-scoped persistence in PhysioMotion AI.", project: PHYSIO },
  { name: "SQLite", category: "Databases", usage: "Local development and test databases." },

  // AI & Agents
  { name: "AI Agents", category: "AI & Agents", usage: "Bounded agent architecture in Sandy Mac and NEXA, the portfolio agent.", project: SANDY },
  { name: "Tool Calling", category: "AI & Agents", usage: "Structured command parsing and allowlisted tool execution in Sandy.", project: SANDY },
  { name: "Model Context Protocol (MCP)", category: "AI & Agents", usage: "Server-side tool discovery boundary for the portfolio's Rival integration." },
  { name: "Agent2Agent (A2A)", category: "AI & Agents", usage: "Rival A2A v0.3 adapter boundary for NEXA (requires a server runtime key to go live)." },
  { name: "Agent Workflows", category: "AI & Agents", usage: "Multi-step evaluation and review procedures, not autonomous execution.", project: DEVHUB },
  { name: "Prompt Engineering", category: "AI & Agents", usage: "Bounded prompts, explicit uncertainty and output schemas." },
  { name: "AI Evaluation", category: "AI & Agents", usage: "Evidence-based verdicts on agent outputs; Mercor evaluation experience." },
  { name: "Rival", category: "AI & Agents", usage: "NEXA agent configuration with five specialist roles and knowledge entries; live A2A calls require the server key." },

  // Developer Tools
  { name: "Git", category: "Developer Tools", usage: "Version control for every project." },
  { name: "GitHub", category: "Developer Tools", usage: "Repositories, CI workflows and collaboration.", project: DEVHUB },
  { name: "VS Code", category: "Developer Tools", usage: "Primary editor." },
  { name: "Electron", category: "Developer Tools", usage: "Desktop shell for the Sandy Mac AI Assistant.", project: SANDY },
  { name: "npm", category: "Developer Tools", usage: "Package management across the JS/TS projects." },

  // Cloud & Deployment
  { name: "Vercel", category: "Cloud & Deployment", usage: "Production hosting for this portfolio and PhysioMotion AI.", project: PHYSIO },
  { name: "Render", category: "Cloud & Deployment", usage: "Backend hosting for the DevHub AI API.", project: DEVHUB },
  { name: "Docker", category: "Cloud & Deployment", usage: "Container configuration in the DevHub repository.", project: DEVHUB },
  { name: "GitHub Actions", category: "Cloud & Deployment", usage: "CI workflows for tests and checks.", project: DEVHUB },

  // Testing
  { name: "Playwright", category: "Testing", usage: "Desktop and mobile browser tests for the portfolio; UI tests are not claimed for Sandy's macOS shell." },
  { name: "pytest", category: "Testing", usage: "Backend API and schema tests in DevHub AI.", project: DEVHUB },
  { name: "Vitest", category: "Testing", usage: "Unit and component tests across the projects." },
  { name: "Unit Testing", category: "Testing", usage: "Parser, evaluation and component-level coverage." },
  { name: "API Testing", category: "Testing", usage: "Request validation, auth flows and error handling." },
  { name: "Debugging", category: "Testing", usage: "Root-cause analysis across frontend and backend stacks." },
  { name: "Quality Assurance", category: "Testing", usage: "Evidence checklists and release verification." },

  // Design
  { name: "Responsive Design", category: "Design", usage: "Mobile-first layouts verified from 320px to 1920px." },
];

export function techsByCategory(): Record<Category, Tech[]> {
  const grouped = {} as Record<Category, Tech[]>;
  for (const category of CATEGORIES) grouped[category] = [];
  for (const tech of TECHS) grouped[tech.category].push(tech);
  return grouped;
}

/**
 * Compact labels for the globe tiles. Full names stay available in the
 * details panel, the category list and each tile's accessible label.
 */
export const TECH_SHORT_NAMES: Record<string, string> = {
  "Model Context Protocol (MCP)": "MCP",
  "Agent2Agent (A2A)": "A2A",
  "React Three Fiber": "R3F",
  "Prompt Engineering": "Prompting",
  "Agent Workflows": "Workflows",
  "Tool Calling": "Tool use",
  "AI Evaluation": "AI Eval",
  "AI Agents": "Agents",
  "REST APIs": "REST",
  "GitHub Actions": "GH Actions",
  "Tailwind CSS": "Tailwind",
  "Framer Motion": "Motion",
  "Unit Testing": "Unit tests",
  "API Testing": "API tests",
  "Quality Assurance": "QA",
  "Responsive Design": "Responsive",
  PostgreSQL: "Postgres",
};

export function shortNameFor(tech: Tech): string {
  return TECH_SHORT_NAMES[tech.name] ?? tech.name;
}
