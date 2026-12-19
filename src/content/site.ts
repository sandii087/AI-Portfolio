/**
 * Single verified source of truth for the portfolio.
 * Every public claim here is traceable to EVIDENCE_CHECKLIST.md in ../AI-Resume.
 * Do not add unverified metrics, titles, or links.
 */

export const site = {
  name: "Sandeep Yadav",
  initials: "SY",
  roleLine:
    "AI Evaluator  |  AI Quality Assurance  |  Agentic AI  |  Full-Stack AI Engineer",
  headline:
    "I evaluate intelligent systems, investigate failures, and build reliable AI-powered applications.",
  summary:
    "B.Tech IT graduate (2025) with hands-on experience in rubric-based AI evaluation and full-stack AI engineering. Remote contract evaluation work at Mercor covered Hindi/Hinglish language quality, interactive widget testing, and backend authorization review. Independently built a 3D anatomy learning platform with a validated tool-call protocol, a developer collaboration workspace with opt-in AI drafting, and a macOS desktop assistant with allowlisted command execution and automated tests. Seeking AI Evaluator, AI Agent Evaluation & Quality, and LLM Evaluation roles.",
  location: "Varanasi, Uttar Pradesh, India",
  email: "keeponn87@gmail.com",
  phone: "+91 8004217248",
  github: "https://github.com/sandii087",
  linkedin: "https://www.linkedin.com/in/sandeep-yadav-321414229",
  portfolioUrl: "https://sandeep-ai-portfolio.vercel.app",
  resumePdf: "/resume/AI_Evaluator_Resume.pdf",
  resumeDocx: "/resume/AI_Evaluator_Resume.docx",
  availability:
    "Open to AI Evaluation, Agent Evaluation & Quality, and Full-Stack AI Engineering roles",
} as const;

export type Project = {
  slug: string;
  index: string;
  title: string;
  subtitle: string;
  status: "Shipped prototype" | "Working prototype" | "In active development";
  statusNote: string;
  problem: string;
  role: string;
  architecture: string[];
  tech: string[];
  features: string[];
  challenges: string[];
  testing: string[];
  qa: string[];
  results: string[];
  caveats: string[];
  github?: { url: string; label: string };
  demo?: { url: string; label: string };
  screenshots: { src: string; alt: string; caption: string }[];
};

export const projects: Project[] = [
  {
    slug: "physiomotion-ai",
    index: "01",
    title: "PhysioMotion AI",
    subtitle: "Interactive 3D anatomy & movement learning platform",
    status: "Shipped prototype",
    statusNote:
      "Publicly reachable on Vercel. Source repository is private. Educational content is draft and unreviewed; payments are test-mode and disabled.",
    problem:
      "Physiotherapy learners need an interactive way to explore anatomy and movement. Existing material is mostly static and offers no safe link between an AI explanation and what the 3D viewer actually displays.",
    role: "Independent engineer — application, AI integration, and QA",
    architecture: [
      "Next.js App Router with React and TypeScript, styled with Tailwind CSS",
      "Three.js / React Three Fiber viewer loading a licensed anatomy GLB",
      "Supabase Auth with row-level-security-scoped persistence",
      "Server-only AI provider routing: Gemini streaming SSE and CortexOne Rival A2A message/send",
      "Validated viewer-tool protocol bridging model output to a pure viewer reducer",
    ],
    tech: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "Three.js / R3F",
      "Supabase",
      "Gemini",
      "CortexOne Rival",
      "Vitest",
      "Playwright",
    ],
    features: [
      "3D anatomy viewer with 151 licensed structures (CC BY-SA 4.0) and 239,804 triangles",
      "39 draft movement records, each with a draft motion definition",
      "Study planner, flashcards, progress tracking, and a draft quiz/viva interface",
      "Streaming AI study partner with server-side provider routing",
      "16 allowlisted viewer tools with strict enum, ID, range, and clamp validation",
      "HMAC-verified payment webhook scaffolding with pending-until-verified activation (test mode only)",
    ],
    challenges: [
      "Preventing an LLM from driving the viewer with arbitrary actions — solved with an explicit allowlist and validated tool payloads",
      "Keeping model-provider keys and supplier traffic server-only",
      "Representing licensed anatomy honestly when only grouped bone entries are available",
      "Avoiding over-claiming draft educational content as clinically reviewed material",
    ],
    testing: [
      "Vitest unit suite across viewer state, tool validation, movements, quiz, flashcards, entitlements, and rate limiting",
      "Playwright desktop and mobile e2e learning-flow specification (documented 35 passed, 1 skipped)",
      "Integration verification scripts for configuration, RLS probes, and payment-schema structure",
    ],
    qa: [
      "Viewer tools checked against enums, valid structure IDs, joint IDs, motion slugs, and bounded numeric ranges",
      "Anonymous RLS probes returned HTTP 401 on protected tables",
      "Availability labels describe key configuration, not a live provider health check",
      "Educational disclaimer shown throughout: not medical advice, diagnosis, or treatment",
    ],
    results: [
      "Live application reachable at physiomotion-ai-nine.vercel.app",
      "Licensed 3D model and attribution packaged in the repository",
      "Validated tool dispatch exercised in unit tests",
    ],
    caveats: [
      "Source repository is private; no public GitHub link is presented",
      "All movement and anatomy content is draft — no clinical validation or measured ranges of motion",
      "Payments are test-mode scaffolding and disabled by default",
      "No RAG, vector search, or autonomous agent capability is claimed",
    ],
    github: {
      url: "https://github.com/sandii087/PhysioMotion-AI",
      label: "GitHub (private)",
    },
    demo: {
      url: "https://physiomotion-ai-nine.vercel.app",
      label: "Live application",
    },
    screenshots: [
      {
        src: "/projects/physiomotion-overview.webp",
        alt: "PhysioMotion AI signed-in workspace showing the movement library and study progress",
        caption: "Signed-in workspace — movement library and study progress (real application screenshot)",
      },
      {
        src: "/projects/physiomotion-library.webp",
        alt: "PhysioMotion AI movement library showing draft movement cards",
        caption: "Movement library — entries explicitly marked as draft content",
      },
    ],
  },
  {
    slug: "devhub-ai",
    index: "02",
    title: "DevHub AI",
    subtitle: "Developer collaboration workspace with opt-in AI drafting",
    status: "In active development",
    statusNote:
      "Public repository with a working devhub/ application. A live deployment was documented previously but was not reachable during the latest check.",
    problem:
      "Small engineering teams need one place for private projects, versioned tasks, and technical discussion — with AI assistance that stays opt-in and bounded rather than acting autonomously.",
    role: "Independent full-stack engineer",
    architecture: [
      "React 18 + TypeScript + Vite frontend with Vitest and Playwright",
      "FastAPI, SQLAlchemy 2.0, Alembic, and PostgreSQL backend",
      "OIDC sessions with Authlib and PyJWT",
      "Signed GitHub webhook metadata synchronization",
      "Docker, Compose, and a Render blueprint for deployment configuration",
    ],
    tech: [
      "Python",
      "FastAPI",
      "PostgreSQL",
      "SQLAlchemy",
      "Alembic",
      "React",
      "TypeScript",
      "Docker",
      "OpenAI Responses API",
    ],
    features: [
      "Organizations and roles with private projects and grants",
      "Versioned tasks plus discussions and replies",
      "OIDC-based authentication sessions",
      "Signed GitHub webhook metadata sync",
      "Opt-in AI drafting using the Responses API with store=false, no tools, bounded output, and database quotas",
    ],
    challenges: [
      "Keeping AI drafting explicitly opt-in and limited by project/admin controls",
      "Verifying webhook signatures before trusting external metadata",
      "Separating the devhub/ application from an unrelated analytics project in the same repository root",
    ],
    testing: [
      "Backend pytest suite and schema checks",
      "Frontend Vitest suite plus Playwright end-to-end tests",
      "GitHub Actions CI workflows for the devhub application",
    ],
    qa: [
      "Authorization boundaries expressed through roles, grants, and private projects",
      "AI requests configured with no tools and bounded output",
      "Deployment configuration reviewed as infrastructure — not claimed as a verified running service",
    ],
    results: [
      "Public repository available at github.com/sandii087/devhub-ai",
      "CI, container, and deployment configuration present in source",
    ],
    caveats: [
      "Live demo link is not currently verified; it is not presented as a working button",
      "No RAG pipeline or autonomous agent behavior is claimed",
      "Repository description mentions agents/RAG, but the code supports opt-in drafting only",
    ],
    github: { url: "https://github.com/sandii087/devhub-ai", label: "GitHub (public)" },
    screenshots: [
      {
        src: "/projects/devhub-login.webp",
        alt: "DevHub AI sign-in screen with Google, GitHub, and email options",
        caption: "DevHub AI authentication screen (real application screenshot)",
      },
    ],
  },
  {
    slug: "sandy-mac-ai-assistant",
    index: "03",
    title: "Sandy Mac AI Assistant",
    subtitle: "macOS desktop assistant with allowlisted command execution",
    status: "Working prototype",
    statusNote:
      "Early-stage local prototype. No public repository; source is available on request. Cloud AI, voice, and vision capabilities are scaffolded or planned and are not presented as integrated.",
    problem:
      "Desktop automation is powerful and risky. A helpful assistant should turn natural language into a small, inspectable set of safe actions rather than run arbitrary commands.",
    role: "Independent engineer — desktop app, command parser, and safety boundaries",
    architecture: [
      "Electron 45 menu-bar application with an isolated renderer (contextIsolation, sandbox, no nodeIntegration)",
      "Frozen contextBridge API between renderer and main process",
      "Typed command parser producing structured, single or multi-step action plans",
      "Fixed macOS binaries invoked through execFile with argument arrays",
      "Optional Rival / Inworld HTTP adapters gated behind user-supplied credentials",
    ],
    tech: [
      "Electron 45",
      "JavaScript",
      "Node.js test runner",
      "macOS automation",
      "Rival (optional)",
      "Inworld (optional)",
    ],
    features: [
      "Allowlisted actions for apps, websites, volume, brightness, screenshots, file search, notes, time, and 'Ask AI'",
      "Natural-language parsing into typed plans, including multi-step requests",
      "Screenshots captured to a temporary directory and cleaned up after use",
      "File search capped at 12 results; only a user-selected result can be opened",
      "Local notes stored with restrictive file permissions",
    ],
    challenges: [
      "Refusing shell-style and arbitrary program input while remaining useful",
      "Ensuring a partially matched AI-proposed plan is never executed",
      "Keeping credentials out of source and redacting them from error output",
      "Applying timeouts to every external and macOS process call",
    ],
    testing: [
      "Five Node.js test-runner tests — re-run locally with 5 passing and 0 failing",
      "Coverage includes wake-phrase normalization, volume/mute, brightness/file/music parsing, shell-command rejection, and multi-step plans",
    ],
    qa: [
      "Explicit no-shell rule: user input is never passed to a shell",
      "Maximum five actions per request; partially matched AI plans are rejected",
      "Bearer/basic tokens are redacted and error bodies capped",
      "Strict CSP and permission handler restrict renderer capabilities",
    ],
    results: [
      "5/5 parser and boundary tests passing on Node.js 26",
      "Local menu-bar application with a global shortcut and tray controls",
    ],
    caveats: [
      "No public GitHub repository — source is available on request",
      "Rival/Inworld invocation is credential-gated and was not verified end to end",
      "Voice and vision are not integrated; wake-word and screenshot analysis are planned",
      "Not a hardened or notarized production application",
    ],
    github: undefined,
    demo: undefined,
    screenshots: [],
  },
];

export type Experience = {
  company: string;
  title: string;
  period: string;
  location: string;
  intro: string;
  assignments: { name: string; detail: string }[];
  methods: string[];
};

export const experience: Experience[] = [
  {
    company: "Mercor",
    title: "AI Evaluation & Technical Review (Remote Contract)",
    period: "2026",
    location: "Remote",
    intro:
      "Contract evaluation and technical review work across language quality, interactive product testing, and backend authorization analysis. Assignments were evaluation tasks — not software products developed by me.",
    assignments: [
      {
        name: "Project Pyramid",
        detail:
          "Completed 230+ Hindi/Hinglish language-evaluation tasks covering language, script, locale fit, and annotation quality.",
      },
      {
        name: "Project Goldfish",
        detail:
          "Evaluated interactive AI-powered widgets across Math, Finance, Engineering, and Physics — testing desktop/mobile functionality, responsiveness, correctness, and usability against a structured rubric.",
      },
      {
        name: "Project Odin",
        detail:
          "Reviewed backend record-ownership checks for a record-reading endpoint and documented a six-case assessment with code evidence, uncertainties, and a final recommendation.",
      },
      {
        name: "Project Dawn",
        detail:
          "Completed reviewer onboarding and qualification for macOS workflow recording review. No task content, proprietary rubric, or private material is reproduced here.",
      },
    ],
    methods: [
      "Rubric-based judgments with written rationale",
      "Evidence-supported review and uncertainty documentation",
      "Locale, script, and linguistic-relevance assessment",
      "Functional, correctness, and responsive-interface testing",
      "Authorization and ownership-check analysis",
    ],
  },
];

export const certifications = [
  {
    title: "Introduction to Agents",
    issuer: "Mercor",
    type: "Certificate of Recognition",
    date: "December 17, 2026",
    id: "MRC-2026-RPXCAHYD",
    url: "https://work.mercor.com/learn/verify/MRC-2026-RPXCAHYD",
    image: "/certificates/mercor-introduction-to-agents.webp",
    note: "Online verification confirmed: “Verified credential — Sandeep Yadav is Mercor-certified.”",
    featured: true,
  },
  {
    title: "Agents and Workflows",
    issuer: "OpenAI Academy",
    date: "October 22, 2026",
    url: "https://oaiacademy.credential.net/65ae84e9-0386-47f5-915f-d3c17fb48a1a#acc.uBw2Okom",
    featured: false,
  },
  {
    title: "Apply AI at Work Pathway Completion",
    issuer: "OpenAI Academy",
    date: "October 22, 2026",
    url: "https://oaiacademy.credential.net/fbfb3f74-ecaf-4ac3-8b0e-aa7ab5172ffe#acc.Jr04EuHp",
    featured: false,
  },
  {
    title: "Applied AI Foundations",
    issuer: "OpenAI Academy",
    date: "October 11, 2026",
    url: "https://oaiacademy.credential.net/82638ac6-5d3a-4597-8964-118c3e7f44d8#acc.tWT9CDgI",
    featured: false,
  },
  {
    title: "Databases and SQL for Data Science with Python",
    issuer: "IBM / Coursera",
    date: "March 2026",
    url: null,
    featured: false,
  },
  {
    title: "Problem Solving (Basic)",
    issuer: "HackerRank",
    date: "March 2024",
    url: null,
    featured: false,
  },
] as const;

export const education = {
  degree: "B.Tech in Information Technology",
  school: "Ajay Kumar Garg Engineering College, Ghaziabad",
  period: "2021 – 2025",
  score: "CGPA: 7.17/10",
};

export const skillGroups = [
  {
    title: "AI Evaluation & QA",
    items: [
      "Rubric-based assessment",
      "LLM output evaluation",
      "Agent behavior review",
      "Annotation quality review",
      "Issue documentation",
      "Acceptance criteria validation",
    ],
  },
  {
    title: "LLM & Agent Evaluation",
    items: [
      "Structured tool/function calling",
      "Validated tool execution",
      "Prompt design",
      "Safety guardrails",
      "Human-in-the-loop review",
      "Hindi/Hinglish script & locale QA",
    ],
  },
  {
    title: "Testing & Automation",
    items: ["Vitest", "Playwright", "pytest", "Node.js test runner", "Test case design"],
  },
  {
    title: "Full-Stack Engineering",
    items: ["Next.js", "React", "FastAPI", "Node.js", "Electron", "REST APIs"],
  },
  {
    title: "Programming",
    items: ["Python", "TypeScript", "JavaScript", "Java", "SQL"],
  },
  {
    title: "Databases",
    items: ["PostgreSQL", "Supabase (Auth/RLS)", "MySQL", "SQLite"],
  },
  {
    title: "Deployment & Developer Tools",
    items: ["Vercel", "Docker", "GitHub Actions", "Git", "Render configuration"],
  },
];

export const currentWork = {
  intro:
    "Verified, locally documented work in progress. No live activity counters or statistics are shown.",
  active: [
    "PhysioMotion AI — reconciling local development with the deployed Vercel build; quiz/viva and movement content remain draft",
    "DevHub AI — maintaining the public repository, CI workflows, and opt-in AI drafting controls",
    "AI-Portfolio — this evaluation-focused portfolio, built locally and awaiting deployment approval",
  ],
  focus: [
    "Deterministic agent evaluation: evidence, tool boundaries, and reproducible verdicts",
    "Guardrail design for model-driven tool invocation",
    "Accessible, fast interfaces with restrained motion",
  ],
  milestones: [
    "Mercor Introduction to Agents certificate verified online (December 17, 2026)",
    "Sandy Mac assistant parser suite re-run: 5/5 passing",
    "Three featured projects documented against local source and live pages",
  ],
  planned: [
    "Publish this portfolio after owner approval",
    "Request access / prepare a sanitized public repository for Sandy Mac AI Assistant, subject to approval",
    "Add clinical review before any PhysioMotion content is presented as validated",
    "Replace the résumé portfolio link with the new deployment URL after approval",
  ],
};
