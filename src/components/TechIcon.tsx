"use client";

import type { IconType } from "react-icons";
import {
  SiCss,
  SiDocker,
  SiElectron,
  SiFastapi,
  SiFramer,
  SiGit,
  SiGithub,
  SiGithubactions,
  SiHtml5,
  SiJavascript,
  SiModelcontextprotocol,
  SiNextdotjs,
  SiNodedotjs,
  SiNpm,
  SiPostgresql,
  SiPytest,
  SiPython,
  SiReact,
  SiRender,
  SiSqlalchemy,
  SiSqlite,
  SiSupabase,
  SiTailwindcss,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
  SiVitest,
} from "react-icons/si";
import {
  LuArrowLeftRight,
  LuBot,
  LuBug,
  LuCheckCheck,
  LuCodeXml,
  LuDatabase,
  LuGauge,
  LuMessageSquareCode,
  LuMonitorSmartphone,
  LuShieldCheck,
  LuSparkles,
  LuTestTube,
  LuWebhook,
  LuWorkflow,
  LuWrench,
} from "react-icons/lu";

/**
 * Technology icons from react-icons: Simple Icons (CC0) for brands and
 * Lucide (ISC) for generic concepts. Every icon is decorative - the button's
 * accessible name always carries the full technology name.
 */
const ICONS: Record<string, IconType> = {
  Python: SiPython,
  JavaScript: SiJavascript,
  TypeScript: SiTypescript,
  SQL: LuDatabase,
  HTML: SiHtml5,
  CSS: SiCss,
  React: SiReact,
  "Next.js": SiNextdotjs,
  "Tailwind CSS": SiTailwindcss,
  "Three.js": SiThreedotjs,
  "React Three Fiber": SiReact,
  "Framer Motion": SiFramer,
  "Node.js": SiNodedotjs,
  FastAPI: SiFastapi,
  "REST APIs": LuWebhook,
  SQLAlchemy: SiSqlalchemy,
  PostgreSQL: SiPostgresql,
  Supabase: SiSupabase,
  SQLite: SiSqlite,
  "AI Agents": LuBot,
  "Tool Calling": LuWrench,
  "Model Context Protocol (MCP)": SiModelcontextprotocol,
  "Agent2Agent (A2A)": LuArrowLeftRight,
  "Agent Workflows": LuWorkflow,
  "Prompt Engineering": LuMessageSquareCode,
  "AI Evaluation": LuGauge,
  Rival: LuSparkles,
  Git: SiGit,
  GitHub: SiGithub,
  "VS Code": LuCodeXml,
  Electron: SiElectron,
  npm: SiNpm,
  Vercel: SiVercel,
  Render: SiRender,
  Docker: SiDocker,
  "GitHub Actions": SiGithubactions,
  Playwright: LuTestTube,
  pytest: SiPytest,
  Vitest: SiVitest,
  "Unit Testing": LuCheckCheck,
  "API Testing": LuWebhook,
  Debugging: LuBug,
  "Quality Assurance": LuShieldCheck,
  "Responsive Design": LuMonitorSmartphone,
};

function initials(name: string): string {
  return name
    .split(/[\s(]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export default function TechIcon({ name, className = "" }: { name: string; className?: string }) {
  const Icon = ICONS[name];
  if (Icon) return <Icon aria-hidden className={className} />;
  return (
    <span
      aria-hidden
      className={`grid place-items-center rounded-full border border-current font-mono text-[7px] font-semibold leading-none ${className}`}
    >
      {initials(name)}
    </span>
  );
}
