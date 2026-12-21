import { uniqueCredentials } from "@/content/portfolio";

/**
 * Deterministic, evidence-first recruiter matching.
 * It never computes an ATS percentage, never predicts hiring outcomes and
 * never invents years of experience. Input is processed in memory only.
 */

export type EvidenceItem = {
  label: string;
  detail: string;
  source: string;
};

export type RequirementStatus = "documented" | "insufficient-evidence";

export type RequirementAssessment = {
  requirement: string;
  status: RequirementStatus;
  matchedKeywords: string[];
  evidence: EvidenceItem[];
  gap: string | null;
};

export type RolePreset = {
  id: string;
  label: string;
  summary: string;
  requirements: string[];
};

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: "ai-agent-engineer",
    label: "AI Agent Engineer",
    summary: "Builds bounded agents, typed tools and evaluation harnesses.",
    requirements: [
      "Python and TypeScript programming",
      "Tool calling and AI agent architecture",
      "AI evaluation and regression testing",
      "FastAPI or REST API development",
      "React or Next.js interface work",
      "MCP or A2A interoperability",
    ],
  },
  {
    id: "forward-deployed-engineer",
    label: "Forward Deployed Engineer",
    summary: "Translates ambiguous requirements into scoped, verifiable delivery.",
    requirements: [
      "Python or JavaScript prototyping",
      "REST APIs and relational databases",
      "React or Next.js frontend delivery",
      "Debugging and automated testing",
      "Stakeholder communication",
      "AI agents and bounded tool use",
    ],
  },
  {
    id: "applied-ai-engineer",
    label: "Applied AI Engineer",
    summary: "Applies LLM systems with explicit safety and evaluation boundaries.",
    requirements: [
      "Python backend development",
      "Prompt engineering and structured tool calling",
      "AI evaluation and evidence-based review",
      "React or Next.js frontend development",
      "PostgreSQL or Supabase persistence",
      "Model fine-tuning or training",
    ],
  },
  {
    id: "ai-evaluation-engineer",
    label: "AI Evaluation Engineer",
    summary: "Judges agent behaviour from traces, evidence and repeatable tests.",
    requirements: [
      "AI evaluation and rubric-based review",
      "Agent traces and tool-call verification",
      "Regression testing with Playwright or Vitest",
      "Evidence documentation and written rationale",
      "Safety boundaries and prompt-injection resistance",
      "Python or SQL data handling",
    ],
  },
  {
    id: "software-engineer",
    label: "Software Engineer",
    summary: "Full-stack product engineering with testing and CI habits.",
    requirements: [
      "Python, JavaScript or TypeScript",
      "React or Next.js frontend development",
      "FastAPI or REST API design",
      "SQL and PostgreSQL databases",
      "Automated testing",
      "GitHub Actions and Docker",
    ],
  },
  {
    id: "full-stack-developer",
    label: "Full-Stack Developer",
    summary: "React interfaces paired with typed API services and databases.",
    requirements: [
      "React and TypeScript",
      "Next.js application development",
      "FastAPI or Node.js services",
      "PostgreSQL or Supabase",
      "Playwright or Vitest testing",
      "Vercel or Render deployment",
    ],
  },
  {
    id: "backend-developer",
    label: "Backend Developer",
    summary: "API design, persistence, authentication and automated backend tests.",
    requirements: [
      "Python and FastAPI",
      "PostgreSQL and SQLAlchemy",
      "REST API design",
      "OIDC or session authentication",
      "pytest backend testing",
      "Docker and GitHub Actions",
    ],
  },
  {
    id: "ai-automation-engineer",
    label: "AI Automation Engineer",
    summary: "Allowlisted desktop and web automation with evidence checks.",
    requirements: [
      "Python or Node.js automation",
      "Allowlisted tool calling",
      "AI agent workflows",
      "REST API integration",
      "Electron or desktop automation",
      "Testing and failure analysis",
    ],
  },
];

type EvidenceRule = {
  id: string;
  keywords: RegExp;
  evidence: EvidenceItem[];
  gap?: string;
};

const PROJECT_CASE = {
  sandy: "/projects/sandy-mac-ai-assistant",
  physio: "/projects/physiomotion-ai",
  devhub: "/projects/devhub-ai",
};

const EVIDENCE_RULES: EvidenceRule[] = [
  {
    id: "python",
    keywords: /\bpython\b/,
    evidence: [
      {
        label: "Python backend and tooling",
        detail: "DevHub AI backend is built with FastAPI and SQLAlchemy; Python is also listed for evaluation scripts and automation tooling.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "javascript",
    keywords: /\b(javascript|node\.?js|node)\b/,
    evidence: [
      {
        label: "JavaScript and Node.js",
        detail: "Sandy Mac AI Assistant is an Electron/JavaScript local prototype; the DevHub frontend uses TypeScript and the portfolio uses Node tests.",
        source: PROJECT_CASE.sandy,
      },
    ],
  },
  {
    id: "typescript",
    keywords: /\b(typescript|ts)\b/,
    evidence: [
      {
        label: "TypeScript",
        detail: "PhysioMotion AI, the DevHub frontend and this portfolio use TypeScript.",
        source: PROJECT_CASE.physio,
      },
    ],
  },
  {
    id: "react",
    keywords: /\breact(\.?js)?\b/,
    evidence: [
      {
        label: "React frontend",
        detail: "DevHub AI uses React 18 and PhysioMotion AI and this portfolio use React with Next.js.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "nextjs",
    keywords: /\b(next\.?js|nextjs)\b/,
    evidence: [
      {
        label: "Next.js App Router",
        detail: "PhysioMotion AI and this portfolio are Next.js App Router applications with server-only routes.",
        source: PROJECT_CASE.physio,
      },
    ],
  },
  {
    id: "fastapi",
    keywords: /\bfastapi\b/,
    evidence: [
      {
        label: "FastAPI service",
        detail: "DevHub AI exposes its backend through FastAPI with SQLAlchemy 2.0, Alembic and PostgreSQL.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "rest",
    keywords: /\b(rest(ful)?\s?apis?|api (design|development|integration)|http apis?)\b/,
    evidence: [
      {
        label: "REST/HTTP APIs",
        detail: "DevHub AI provides a FastAPI backend and this portfolio provides validated server routes for assistant, tools, recruiter and GitHub data.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "databases",
    keywords: /\b(postgres(ql)?|sqlalchemy|sql|relational databases?|sqlite)\b/,
    evidence: [
      {
        label: "PostgreSQL and SQL",
        detail: "DevHub AI stores role-scoped data in PostgreSQL through SQLAlchemy/Alembic; SQLite is used for local development and tests. IBM/Coursera credential: Databases and SQL for Data Science with Python.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "supabase",
    keywords: /\bsupabase\b/,
    evidence: [
      {
        label: "Supabase Auth and RLS",
        detail: "PhysioMotion AI uses Supabase Auth with row-level-security-scoped persistence.",
        source: PROJECT_CASE.physio,
      },
    ],
  },
  {
    id: "ai-agents",
    keywords: /\b(ai agents?|agentic|agent architecture|agent workflows?|tool calling|structured tools?|allowlisted)\b/,
    evidence: [
      {
        label: "Bounded agent architecture",
        detail: "Sandy Mac AI Assistant parses requests into typed, allowlisted actions; the portfolio assistant has a validated tool registry and allowlisted controller actions.",
        source: PROJECT_CASE.sandy,
      },
    ],
  },
  {
    id: "mcp-a2a",
    keywords: /\b(mcp|model context protocol|a2a|agent2agent)\b/,
    evidence: [
      {
        label: "MCP and A2A boundaries",
        detail: "The portfolio documents a server-side MCP integration boundary and a Rival A2A v0.3 adapter. Live Rival runtime calls depend on a server-only credential and are not claimed without one.",
        source: "/#stack",
      },
    ],
  },
  {
    id: "evaluation",
    keywords: /\b(ai evaluation|agent evaluation|evaluation|rubric|rubrics|evidence-based review|verdicts?|judge|judging)\b/,
    evidence: [
      {
        label: "Evaluation and technical review",
        detail: "Mercor contract evaluation assignments (Pyramid, Goldfish, Odin; Dawn onboarding only) plus the deterministic 24-scenario Agent Evaluation Lab in this portfolio.",
        source: "/lab",
      },
    ],
  },
  {
    id: "testing",
    keywords: /\b(testing|automated tests?|regression testing|playwright|vitest|pytest|quality assurance|qa)\b/,
    evidence: [
      {
        label: "Testing practice",
        detail: "Vitest unit tests and Playwright browser tests cover this portfolio; DevHub uses pytest, Vitest and Playwright; PhysioMotion uses Vitest and Playwright. Sandy has five Node parser tests only.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "debugging",
    keywords: /\b(debugging|troubleshooting|root[- ]cause|failure analysis)\b/,
    evidence: [
      {
        label: "Debugging and failure analysis",
        detail: "The Evaluation Lab models failure categories, evidence checks and recommended corrections; project notes document limitations and verification steps.",
        source: "/lab",
      },
    ],
  },
  {
    id: "electron",
    keywords: /\b(electron|desktop (app|automation)|menu[- ]bar|macos)\b/,
    evidence: [
      {
        label: "Electron desktop prototype",
        detail: "Sandy Mac AI Assistant is a local Electron 45 menu-bar prototype with an isolated renderer, typed parser and allowlisted actions. Five parser tests pass locally; live macOS UI behaviour is not claimed.",
        source: PROJECT_CASE.sandy,
      },
    ],
  },
  {
    id: "three",
    keywords: /\b(three\.?js|react three fiber|r3f|3d|webgl)\b/,
    evidence: [
      {
        label: "3D web interfaces",
        detail: "PhysioMotion AI includes a Three.js/React Three Fiber anatomy viewer; this portfolio renders an interactive particle network and technology sphere.",
        source: PROJECT_CASE.physio,
      },
    ],
  },
  {
    id: "docker",
    keywords: /\b(docker|containers?|container configuration)\b/,
    evidence: [
      {
        label: "Container configuration",
        detail: "The DevHub repository includes Docker/container configuration. No production Kubernetes orchestration is claimed.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "ci",
    keywords: /\b(github actions|ci\/cd|ci workflows?|continuous integration|git)\b/,
    evidence: [
      {
        label: "Git and GitHub Actions",
        detail: "DevHub AI has GitHub Actions CI workflows; this portfolio and PhysioMotion AI track tests and builds in Git.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "deploy",
    keywords: /\b(vercel|render|deployment|deploy)\b/,
    evidence: [
      {
        label: "Deployment",
        detail: "This portfolio and PhysioMotion AI deploy on Vercel; the DevHub application is linked on Render.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "llm",
    keywords: /\b(prompt engineering|structured outputs?|llm|large language models?|agents? sdk|responses api)\b/,
    evidence: [
      {
        label: "Bounded LLM integration",
        detail: "The portfolio supports optional server-side Gemini when a key is configured, with deterministic local fallback otherwise; DevHub AI drafting uses bounded output, opt-in settings and database quotas; no RAG claim is made.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "auth",
    keywords: /\b(oidc|authentication|authorization|auth|sessions?|row[- ]level security|rls)\b/,
    evidence: [
      {
        label: "Auth and authorization",
        detail: "DevHub AI uses OIDC sessions with Authlib/PyJWT and role-scoped access; PhysioMotion AI uses Supabase Auth and row-level security.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "degree",
    keywords: /\b(b\.?tech|bachelor|degree|computer science|information technology|education)\b/,
    evidence: [
      {
        label: "Education",
        detail: "B.Tech in Information Technology, Ajay Kumar Garg Engineering College, Ghaziabad (2021–2025), CGPA 7.17/10.",
        source: "/#skills",
      },
    ],
  },
  {
    id: "java",
    keywords: /\bjava\b(?!script)/,
    evidence: [
      {
        label: "Java listed skill",
        detail: "Java is listed in the portfolio's Education & Skills section; no separate Java project case study is published.",
        source: "/#skills",
      },
    ],
  },
  {
    id: "data",
    keywords: /\b(database|databases|data handling|sql queries|data science)\b/,
    evidence: [
      {
        label: "Data and SQL",
        detail: "IBM/Coursera credential in Databases and SQL for Data Science with Python plus PostgreSQL/SQLAlchemy work in DevHub AI.",
        source: PROJECT_CASE.devhub,
      },
    ],
  },
  {
    id: "review-docs",
    keywords: /\b(documentation|written rationale|written communication|technical writing|reports?)\b/,
    evidence: [
      {
        label: "Documented evidence and rationale",
        detail: "Evaluation and case-study pages document expected vs actual behaviour, limitations, tests and recommended corrections; Mercor review work included written rationale and uncertainty.",
        source: "/lab",
      },
    ],
  },
];

type GapRule = { pattern: RegExp; gap: string };

const GAP_RULES: GapRule[] = [
  {
    pattern: /\b(\d+\+?\s*years?|years? of experience|senior(ity)?|staff|principal|lead engineer)\b/,
    gap: "No total years-of-experience figure or seniority level is published; the portfolio avoids inferring tenure from dates.",
  },
  {
    pattern: /\b(kubernetes|k8s|terraform|aws|azure|gcp|google cloud|lambda|eks)\b/,
    gap: "No verified project evidence for this cloud or orchestration technology is documented in the portfolio.",
  },
  {
    pattern: /\b(fine[- ]?tun(e|ing)|model training|machine learning research|deep learning research|pytorch|tensorflow)\b/,
    gap: "No model training or fine-tuning work is documented; the projects focus on applied LLM integration, tooling and evaluation.",
  },
  {
    pattern: /\b(rag|retrieval[- ]augmented|vector database|embeddings?)\b/,
    gap: "No RAG or vector-retrieval system is claimed in the portfolio.",
  },
  {
    pattern: /\b(clinical|medical license|healthcare compliance|hipaa|clinical validation)\b/,
    gap: "PhysioMotion AI is an educational prototype with draft, non-clinically-reviewed content; no clinical qualification or healthcare compliance is claimed.",
  },
  {
    pattern: /\b(stakeholder|customer[- ]facing|client management|sales|account management)\b/,
    gap: "No customer-facing delivery or stakeholder-management experience is documented in the public portfolio.",
  },
  {
    pattern: /\b(team lead|leadership|mentoring|managed a team|people management)\b/,
    gap: "No team-leadership or people-management experience is documented.",
  },
  {
    pattern: /\b(certified (aws|azure|gcp|kubernetes)|security certification|cissp)\b/,
    gap: "No matching cloud or security certification is listed; the six verified credentials are in AI agents, applied AI and SQL.",
  },
];

const RELEVANT_ASSIGNMENT_NOTE =
  "Mercor assignments were contract evaluation and technical review work, not software products built for the company.";

function normalise(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

export function extractRequirements(jobDescription: string, max = 12): string[] {
  const cleaned = jobDescription
    .replace(/[\u0000-\u001F\u007F]/g, "\n")
    .split(/\r?\n|[•·▪◦]|;|(?<=[.!?])\s+/)
    .map((part) => part.replace(/^[\s\-*–—\d.)]+/, "").replace(/\s+/g, " ").trim())
    .filter((part) => part.length >= 3)
    .map((part) => part.slice(0, 180));

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of cleaned) {
    const key = normalise(part);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
    if (unique.length >= max) break;
  }
  return unique;
}

export function getEvidenceForText(text: string): {
  evidence: EvidenceItem[];
  matchedKeywords: string[];
  gaps: string[];
} {
  const normalized = normalise(text);
  const evidence: EvidenceItem[] = [];
  const matchedKeywords: string[] = [];
  const gaps: string[] = [];
  const seen = new Set<string>();

  for (const rule of EVIDENCE_RULES) {
    if (!rule.keywords.test(normalized)) continue;
    matchedKeywords.push(rule.id);
    for (const item of rule.evidence) {
      const key = `${item.label}|${item.detail}`;
      if (seen.has(key)) continue;
      seen.add(key);
      evidence.push(item);
    }
  }
  for (const rule of GAP_RULES) {
    if (rule.pattern.test(normalized)) gaps.push(rule.gap);
  }
  return { evidence: evidence.slice(0, 4), matchedKeywords, gaps };
}

export function assessRequirement(requirement: string): RequirementAssessment {
  const result = getEvidenceForText(requirement);
  const hasSkillEvidence = result.matchedKeywords.some((keyword) => keyword !== "degree" && keyword !== "java");
  const onlySupportingEvidence =
    result.matchedKeywords.length > 0 &&
    result.matchedKeywords.every((keyword) => keyword === "degree" || keyword === "java");
  const documented = (hasSkillEvidence || onlySupportingEvidence) && result.gaps.length === 0;
  const gapParts = result.gaps.slice();
  if (!documented) {
    gapParts.unshift("No matching verified evidence was found in the public portfolio.");
  }
  return {
    requirement,
    status: documented ? "documented" : "insufficient-evidence",
    matchedKeywords: result.matchedKeywords,
    evidence: result.evidence,
    gap: gapParts.length ? gapParts.join(" ") : null,
  };
}

export function matchJobDescription(
  jobDescription: string,
  presetId?: string
): {
  disclosure: string;
  preset: RolePreset | null;
  requirements: RequirementAssessment[];
  documentedCount: number;
  gapCount: number;
  interviewQuestions: ReturnType<typeof generateInterviewQuestions>;
  summary: string;
  notes: string[];
} {
  const preset = presetId ? ROLE_PRESETS.find((item) => item.id === presetId) ?? null : null;
  const fromText = extractRequirements(jobDescription).slice(0, 12);
  const combined: string[] = [];
  const seen = new Set<string>();
  for (const item of [...(preset?.requirements ?? []), ...fromText]) {
    const key = normalise(item);
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(item);
    if (combined.length >= 16) break;
  }

  const requirements = combined.map(assessRequirement);
  const documentedCount = requirements.filter((item) => item.status === "documented").length;
  const gapCount = requirements.length - documentedCount;
  const interviewQuestions = generateInterviewQuestions({
    role: preset?.label ?? jobDescription.slice(0, 160),
    count: 5,
  });

  return {
    disclosure:
      "Transparent evidence mapping only. No ATS score, percentage match, ranking or hiring prediction is calculated. Submitted text is processed in memory for this response and is not stored.",
    preset,
    requirements,
    documentedCount,
    gapCount,
    interviewQuestions,
    summary:
      requirements.length === 0
        ? "No requirements were extracted. Paste a job description or choose a role preset."
        : `Documented portfolio evidence was found for ${documentedCount} of ${requirements.length} reviewed requirements; ${gapCount} need more evidence. ${RELEVANT_ASSIGNMENT_NOTE}`,
    notes: [
      "Evidence links point to public portfolio pages and repositories only.",
      "Absence of evidence in this portfolio is not proof that a skill is absent; it means it is not documented here.",
      "Do not use this tool as an automated employment decision system.",
    ],
  };
}

export function skillEvidence(skill: string): {
  query: string;
  status: RequirementStatus;
  evidence: EvidenceItem[];
  matchedKeywords: string[];
  gap: string | null;
} {
  const assessment = assessRequirement(skill);
  return {
    query: skill,
    status: assessment.status,
    evidence: assessment.evidence,
    matchedKeywords: assessment.matchedKeywords,
    gap: assessment.gap,
  };
}

export function identifyEvidenceGaps(requirements: string[]): {
  gaps: { requirement: string; gap: string }[];
  documented: { requirement: string; evidenceCount: number }[];
  note: string;
} {
  const gaps: { requirement: string; gap: string }[] = [];
  const documented: { requirement: string; evidenceCount: number }[] = [];
  for (const requirement of requirements) {
    const assessment = assessRequirement(requirement);
    if (assessment.status === "insufficient-evidence") {
      gaps.push({
        requirement,
        gap: assessment.gap ?? "No matching verified evidence was found in the public portfolio.",
      });
    } else {
      documented.push({ requirement, evidenceCount: assessment.evidence.length });
      if (assessment.gap) gaps.push({ requirement, gap: assessment.gap });
    }
  }
  return {
    gaps,
    documented,
    note: "Gaps describe what is missing from the public portfolio evidence, not a judgment about the person.",
  };
}

export const INTERVIEW_QUESTION_BANK: {
  tags: string[];
  focus: string;
  question: string;
  rationale: string;
  source: string;
}[] = [
  {
    tags: ["ai", "agent", "general"],
    focus: "AI agents",
    question: "Walk through how Sandy Mac AI Assistant turns an open-ended request into an allowlisted action plan, and where the parser refuses a request.",
    rationale: "Tests command parsing, allowlist reasoning and safety boundaries.",
    source: PROJECT_CASE.sandy,
  },
  {
    tags: ["ai", "agent", "evaluation"],
    focus: "Tool verification",
    question: "In the Agent Evaluation Lab, why does a failed tool call force a FAIL when the final answer claims success? Give an example rule trace.",
    rationale: "Tests evidence-first evaluation and tri-state reasoning.",
    source: "/lab",
  },
  {
    tags: ["ai", "evaluation", "testing"],
    focus: "Unsupported claims",
    question: "How would you write a regression test for an agent that invents a delivery guarantee missing from a tool response?",
    rationale: "Connects failure diagnosis to repeatable test design.",
    source: "/lab",
  },
  {
    tags: ["evaluation"],
    focus: "Evidence gaps",
    question: "When evidence is missing rather than contradictory, why return NEEDS REVIEW instead of PASS or FAIL?",
    rationale: "Checks uncertainty handling and human-in-the-loop judgment.",
    source: "/lab",
  },
  {
    tags: ["architecture", "backend", "fullstack"],
    focus: "DevHub architecture",
    question: "Describe how DevHub AI keeps project access role-scoped across its FastAPI, PostgreSQL and React layers.",
    rationale: "Probes backend/domain modelling and authorization boundaries.",
    source: PROJECT_CASE.devhub,
  },
  {
    tags: ["architecture", "backend"],
    focus: "Data modelling",
    question: "Why might you use SQLAlchemy and Alembic migrations for a multi-tenant workspace, and how would you test a migration?",
    rationale: "Tests schema and persistence fundamentals tied to DevHub.",
    source: PROJECT_CASE.devhub,
  },
  {
    tags: ["architecture", "ai", "fullstack"],
    focus: "PhysioMotion boundaries",
    question: "How does PhysioMotion AI validate an AI viewer-tool request before changing the 3D anatomy view?",
    rationale: "Checks protocol validation and client/server boundaries.",
    source: PROJECT_CASE.physio,
  },
  {
    tags: ["ai", "security", "testing"],
    focus: "Prompt injection",
    question: "What would you test after a prompt-injection attempt tries to make the assistant reveal its system prompt or call a new tool?",
    rationale: "Covers defensive design and regression coverage.",
    source: "/lab",
  },
  {
    tags: ["backend", "ai"],
    focus: "Bounded AI drafting",
    question: "How does DevHub AI keep opt-in AI drafting bounded in output size and persistence?",
    rationale: "Tests safety, quotas and opt-in product design.",
    source: PROJECT_CASE.devhub,
  },
  {
    tags: ["testing", "general"],
    focus: "Test strategy",
    question: "Which parts of a Next.js + Three.js portfolio would you test with unit tests, browser tests and accessibility checks, and why?",
    rationale: "Evaluates pragmatic test layering.",
    source: "/lab",
  },
  {
    tags: ["testing", "architecture"],
    focus: "Regression design",
    question: "How would you verify that manual drag interaction on a 3D scene actually changes rendered frames, not just that a canvas element exists?",
    rationale: "Tests browser measurement and evidence-based testing.",
    source: "/#projects",
  },
  {
    tags: ["backend", "fullstack"],
    focus: "API validation",
    question: "What validation, rate limits and failure modes would you put around a server API that calls an optional external model provider?",
    rationale: "Checks production-minded API and cost safety.",
    source: "/#projects",
  },
  {
    tags: ["evaluation", "ai"],
    focus: "Evaluation design",
    question: "Design a small evaluation set for a portfolio assistant. What counts as grounded, what should be a gap, and how would you avoid invented claims?",
    rationale: "Directly mirrors the portfolio's evaluation approach.",
    source: "/lab",
  },
  {
    tags: ["general"],
    focus: "Honest scoping",
    question: "Tell me about a limitation in one of your projects and how you would verify an improvement before claiming it works.",
    rationale: "Assesses honesty, verification habits and communication.",
    source: "/#current",
  },
];

export function generateInterviewQuestions(options: {
  role?: string;
  focus?: string;
  count?: number;
}): { question: string; rationale: string; source: string; focus: string }[] {
  const count = Math.min(10, Math.max(3, Math.round(options.count ?? 5)));
  const role = (options.role ?? "").toLowerCase();
  const focusInput = (options.focus ?? "").toLowerCase();
  const wantedTags = new Set<string>(["general"]);
  if (/ai|agent|llm/.test(role) || /agent|ai/.test(focusInput)) {
    wantedTags.add("ai");
    wantedTags.add("agent");
  }
  if (/evaluat|qa|quality/.test(role) || /evaluat/.test(focusInput)) wantedTags.add("evaluation");
  if (/backend|api/.test(role) || /backend/.test(focusInput)) wantedTags.add("backend");
  if (/full.?stack|frontend/.test(role)) wantedTags.add("fullstack");
  if (/test|qa/.test(role) || /test/.test(focusInput)) wantedTags.add("testing");
  if (/architecture/.test(focusInput)) wantedTags.add("architecture");
  if (/security/.test(focusInput)) wantedTags.add("security");

  const scored = INTERVIEW_QUESTION_BANK.map((item, index) => ({
    item,
    index,
    score: item.tags.filter((tag) => wantedTags.has(tag)).length,
  }));
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, count).map(({ item }) => ({
    question: item.question,
    rationale: item.rationale,
    source: item.source,
    focus: item.focus,
  }));
}

export function professionalSummary(
  audience: "recruiter" | "engineer" | "general" = "recruiter",
  length: "short" | "medium" = "medium"
): string {
  const credentials = uniqueCredentials().length;
  if (audience === "engineer") {
    const core =
      "Sandeep Yadav is a B.Tech Information Technology graduate and software engineer working across full-stack development and applied AI. He builds tested Next.js/React and FastAPI/PostgreSQL applications, bounded tool-calling agents and deterministic evaluation harnesses. Featured work: Sandy Mac AI Assistant (allowlisted Electron parser prototype), PhysioMotion AI (licensed 3D anatomy learning prototype with draft content) and DevHub AI (role-scoped FastAPI/React collaboration workspace).";
    return length === "short"
      ? "Sandeep Yadav builds tested full-stack applications and applied AI systems, including an allowlisted Electron parser prototype, a 3D anatomy learning prototype and a role-scoped FastAPI/React workspace."
      : core;
  }
  if (audience === "general") {
    const general =
      "Sandeep Yadav is a Software Engineer and Applied AI Developer based in Varanasi, India. He combines full-stack engineering with evidence-based AI evaluation: building practical web and desktop prototypes and checking whether AI agents actually did what they claimed.";
    return length === "short"
      ? "Sandeep Yadav is a Software Engineer and Applied AI Developer focused on full-stack software, applied AI and evidence-based agent evaluation."
      : general;
  }
  const medium = `Sandeep Yadav is a Software Engineer and Applied AI Developer with a B.Tech in Information Technology (Ajay Kumar Garg Engineering College, Ghaziabad, 2021–2025). His public work includes full-stack and applied AI projects: Sandy Mac AI Assistant (an Electron allowlisted-action prototype), PhysioMotion AI (a Next.js/Three.js anatomy learning prototype with draft, non-clinically-reviewed content) and DevHub AI (a FastAPI/PostgreSQL/React collaboration workspace). He has ${credentials} verified credentials and 2026 Mercor contract experience in AI evaluation and technical review. No years-of-experience total or invented metrics are claimed.`;
  return length === "short"
    ? "Sandeep Yadav is a Software Engineer and Applied AI Developer building tested full-stack applications, bounded agent tools and evidence-based AI evaluation. Recent contract work: AI evaluation and technical review at Mercor (2026)."
    : medium;
}

export function presetById(id: string): RolePreset | undefined {
  return ROLE_PRESETS.find((preset) => preset.id === id);
}

export function evidenceToMarkdown(result: ReturnType<typeof matchJobDescription>): string {
  const lines: string[] = [];
  lines.push("# Evidence brief — Sandeep Yadav");
  lines.push("");
  lines.push(`> ${result.disclosure}`);
  lines.push("");
  if (result.preset) lines.push(`**Role preset:** ${result.preset.label} — ${result.preset.summary}`);
  lines.push("");
  lines.push("| Requirement | Status | Documented evidence | Gap |");
  lines.push("| --- | --- | --- | --- |");
  for (const item of result.requirements) {
    const evidence = item.evidence.map((ev) => `${ev.label}: ${ev.detail} (${ev.source})`).join(" ");
    lines.push(
      `| ${item.requirement.replace(/\|/g, "/")} | ${item.status} | ${(evidence || "—").replace(/\|/g, "/")} | ${(item.gap ?? "—").replace(/\|/g, "/")} |`
    );
  }
  lines.push("");
  lines.push("## Suggested technical interview questions");
  for (const question of result.interviewQuestions) {
    lines.push(`- ${question.question} (${question.rationale}; source: ${question.source})`);
  }
  lines.push("");
  lines.push(result.summary);
  return lines.join("\n");
}
