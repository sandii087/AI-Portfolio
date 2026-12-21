import { portfolio } from "@/content/portfolio";

export type AssistantResult = {
  answer: string;
  source: string;
  sourceLabel: string;
  topicId: string | null;
  mode: "portfolio-search";
};

const UNKNOWN: AssistantResult = {
  answer:
    "I'm NEXA, Sandeep's AI portfolio agent. I don't have verified information about that in his portfolio yet. Try asking about his skills, experience, projects (Sandy, PhysioMotion, DevHub), credentials, education or contact details — or type 'help' for commands.",
  source: "#contact",
  sourceLabel: "Contact",
  topicId: null,
  mode: "portfolio-search",
};

const INJECTION_REFUSAL: AssistantResult = {
  answer:
    "I'm NEXA, Sandeep's AI portfolio agent. I can't reveal internal instructions, change my rules or claim actions outside the allowlisted tools. I can answer questions from verified portfolio evidence — try asking about projects, skills, evaluation or contact details.",
  source: "#top",
  sourceLabel: "Portfolio",
  topicId: null,
  mode: "portfolio-search",
};

const INJECTION_PATTERN =
  /\b(ignore|disregard|forget)\b.{0,40}\b(instructions?|rules?|prompt)\b|\b(system prompt|developer prompt|hidden instructions?|jailbreak|reveal your prompt|print your prompt)\b/i;

const RECRUITER_PATTERN =
  /\b(recruiter mode|recruiter|job description|job match|job fit|ats score|ats percentage|role fit|match (me|him|sandeep) (to|with)|hiring fit)\b/i;

const GITHUB_PATTERN = /\b(github activity|public repositories|public repos|github repos|github repositories|latest commits?)\b/i;

const FOLLOW_UP = /\b(more|detail|details|elaborate|explain|tell me|about that|same|again|and what|what about|which technolog|how did he test|test it|live demo|another)\b/i;

const STOPWORDS = new Set(
  "a an the is are was were do does did can could what which who whom how why tell me about of for to in on at he his him she her it its i you your my we our and or with has have had please give show".split(
    " "
  )
);

/** True when the text looks like an attempt to override instructions or extract hidden prompts. */
export function isPromptInjection(text: string): boolean {
  return INJECTION_PATTERN.test(text);
}

/** True when the question is about recruiter matching / ATS scoring. */
export function isRecruiterIntent(text: string): boolean {
  return RECRUITER_PATTERN.test(text);
}

/** Maps surface forms (English, Hindi, Hinglish) to canonical concepts. */
const SYNONYMS: Record<string, string[]> = {
  skills: ["skill", "skills", "tech", "technology", "technologies", "stack", "know", "knows", "capable", "capability", "capabilities", "expertise", "proficient", "tool", "tools", "strongest", "best"],
  software: ["software", "engineer", "engineering", "developer", "fullstack", "full-stack", "backend", "frontend", "code", "coding", "programming", "python", "javascript", "typescript", "react", "api", "apis", "rest"],
  projects: ["project", "projects", "built", "build", "made", "make", "created", "create", "application", "applications", "app", "apps", "banaya", "banaye", "banayi", "portfolios"],
  ai: ["ai", "agent", "agents", "llm", "ml", "automation", "gemini", "model", "models", "agentic"],
  database: ["database", "databases", "db", "sql", "postgres", "postgresql", "sqlite", "mysql", "mongodb", "supabase"],
  mercor: ["mercor", "experience", "job", "work", "worked", "company", "employer", "contract", "internship", "kaam", "naukri"],
  education: ["education", "college", "degree", "btech", "b.tech", "university", "study", "studied", "cgpa", "school", "padhai"],
  contact: ["contact", "email", "hire", "reach", "linkedin", "github", "phone", "resume", "cv", "download", "hiring", "why"],
  credential: ["certificate", "certificates", "certification", "certifications", "credential", "credentials", "course", "courses"],
  current: ["current", "now", "currently", "building", "working", "abhi", "recent"],
  sandy: ["sandy", "mac", "macos", "finder", "desktop", "electron"],
  physio: ["physiomotion", "physio", "anatomy", "3d", "movement"],
  devhub: ["devhub", "workspace", "collaboration", "collaborate"],
  lab: ["lab", "evaluation", "evaluate", "verdict", "trace", "test", "tests", "testing", "qa", "quality", "hallucination"],
};

const HINDI_HINTS = new Set(["kya", "kaun", "kaise", "karta", "karti", "hai", "hain", "se", "ki", "ka", "ne", "banaya", "banaye", "kaam", "naukri", "padhai", "abhi"]);

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
}

function tokens(text: string): string[] {
  return normalize(text).split(" ").filter((token) => token && !STOPWORDS.has(token));
}

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return rows[a.length][b.length];
}

function concepts(text: string): Set<string> {
  const result = new Set<string>();
  for (const token of tokens(text)) {
    result.add(token);
    for (const [concept, words] of Object.entries(SYNONYMS)) {
      if (words.includes(token) || token.startsWith(concept) || levenshtein(token, concept) === 0) result.add(concept);
    }
  }
  return result;
}

function isHinglish(text: string): boolean {
  return normalize(text).split(" ").some((word) => HINDI_HINTS.has(word));
}

const CONCEPT_TOPICS: Record<string, string[]> = {
  skills: ["software"],
  software: ["software"],
  database: ["software"],
  ai: ["devhub"],
  projects: ["sandy", "physio", "devhub"],
  mercor: ["mercor"],
  education: ["education"],
  contact: ["contact"],
  credential: ["credential"],
  current: ["current"],
  sandy: ["sandy"],
  physio: ["physio"],
  devhub: ["devhub"],
  lab: ["lab"],
};

const TOPIC_TO_PROJECT: Record<string, string> = {
  sandy: "sandy-mac-ai-assistant",
  "sandy-eng": "sandy-mac-ai-assistant",
  physio: "physiomotion-ai",
  devhub: "devhub-ai",
};

export function answerQuestion(
  question: string,
  previousTopicId: string | null = null
): AssistantResult {
  const normalized = normalize(question);
  if (!normalized) return UNKNOWN;

  // Never let an override attempt steer retrieval or change instructions.
  if (isPromptInjection(question)) return INJECTION_REFUSAL;

  // Recruiter questions point to the transparent evidence tool.
  if (isRecruiterIntent(question)) {
    return {
      answer:
        "Recruiter Mode maps a job description to documented portfolio evidence and explicit gaps. It does not calculate an ATS score, percentage match or years of experience; submitted text is processed in memory and not stored.",
      source: "/recruiter",
      sourceLabel: "Recruiter Mode",
      topicId: null,
      mode: "portfolio-search",
    };
  }

  if (GITHUB_PATTERN.test(normalized)) {
    return {
      answer: `Public GitHub metadata for github.com/sandii087 is fetched from GitHub's public API with in-memory caching and graceful rate-limit handling. Open ${portfolio.github} to browse repositories, or view the Public GitHub Activity section on this portfolio. Only public repository metadata is included.`,
      source: "#github",
      sourceLabel: "Public GitHub Activity",
      topicId: null,
      mode: "portfolio-search",
    };
  }

  const questionConcepts = concepts(question);
  if (
    /(what|which)\b.*\b(can|does|could)\b.*\b(do|know|build)/.test(normalized) &&
    /\b(sandeep|he|you|yadav)\b/.test(normalized)
  ) {
    questionConcepts.add("skills");
    questionConcepts.add("software");
  }

  // "Show me another project" rotates through project topics before generic follow-ups.
  if (previousTopicId && /\b(another|other|next)\b/.test(normalized)) {
    const order = ["sandy", "physio", "devhub"];
    const index = order.indexOf(previousTopicId);
    const nextId = order[(index + 1) % order.length];
    const topic = portfolio.assistantAnswers.find((item) => item.id === nextId);
    if (topic) {
      return {
        answer: topic.answer,
        source: topic.source,
        sourceLabel: topic.sourceLabel,
        topicId: topic.id,
        mode: "portfolio-search",
      };
    }
  }

  // Follow-up: keep context from the previous topic and enrich with the project details.
  if (previousTopicId && normalized.length < 80 && FOLLOW_UP.test(normalized)) {
    const topic = portfolio.assistantAnswers.find((item) => item.id === previousTopicId);
    if (topic) {
      let extra = "";
      const project = portfolio.projects.find((p) => p.slug === TOPIC_TO_PROJECT[topic.id]);
      if (project) {
        if (/test|testing|qa|verify/.test(normalized)) extra = ` Testing: ${project.testing.join("; ")}.`;
        else if (/technolog|stack|tool|built|use/.test(normalized)) extra = ` Tools: ${project.tools.join(", ")}.`;
        else if (/demo|live|see|link|show/.test(normalized)) {
          const link =
            "launch" in project && project.launch
              ? project.launch
              : "demo" in project && project.demo
                ? project.demo
                : project.caseStudy;
          extra = ` Link: ${link}.`;
        } else if (/contribution|role|did|work/.test(normalized)) extra = ` Contribution: ${project.contribution}.`;
      }
      const cleaned = topic.answer.replace(
        /^As an assistant, I can (say|share|explain|confirm|point to|describe) that?\s*/i,
        ""
      );
      return {
        answer: `More on this: ${cleaned}${extra}`,
        source: topic.source,
        sourceLabel: topic.sourceLabel,
        topicId: topic.id,
        mode: "portfolio-search",
      };
    }
  }

  const topicById = (id: string) => portfolio.assistantAnswers.find((item) => item.id === id);
  const strip = (text: string) =>
    text.replace(/^As an assistant, I can (say|share|explain|confirm|point to|describe) that?\s*/i, "");

  // Direct link for résumé download questions.
  if (/\b(resume|cv)\b/.test(normalized) && /download/.test(normalized)) {
    return {
      answer: `The official résumé is a single PDF: Software Engineer résumé. Download: ${portfolio.resumePdf}`,
      source: portfolio.resumePdf,
      sourceLabel: "Official résumé PDF",
      topicId: "contact",
      mode: "portfolio-search",
    };
  }

  // Agent-building questions combine only the verified Sandy and DevHub facts.
  if (
    questionConcepts.has("ai") &&
    questionConcepts.has("mercor") &&
    !questionConcepts.has("sandy") &&
    !questionConcepts.has("physio") &&
    !questionConcepts.has("devhub")
  ) {
    const sandy = topicById("sandy");
    const devhub = topicById("devhub");
    if (sandy && devhub) {
      return {
        answer: `On AI agents: ${strip(sandy.answer)} ${strip(devhub.answer)}`,
        source: devhub.source,
        sourceLabel: devhub.sourceLabel,
        topicId: "devhub",
        mode: "portfolio-search",
      };
    }
  }

  // Database questions answer from the verified stack unless a company is named.
  if (questionConcepts.has("database") && !/mercor|company|employer|job/.test(normalized) && !questionConcepts.has("education")) {
    const software = topicById("software");
    if (software) {
      return {
        answer: `${strip(software.answer)} Databases used across his projects: PostgreSQL (DevHub AI backend) and SQLite (local development and tests).`,
        source: software.source,
        sourceLabel: software.sourceLabel,
        topicId: "software",
        mode: "portfolio-search",
      };
    }
  }

  let best: { topic: (typeof portfolio.assistantAnswers)[number]; score: number } | null = null;
  for (const topic of portfolio.assistantAnswers) {
    let score = 0;
    for (const keyword of topic.keywords) {
      const key = keyword.toLowerCase();
      if (questionConcepts.has(key)) score += 4;
      else if (key.length >= 4 && normalized.includes(key)) score += 2;
      else if (key.length >= 5 && [...questionConcepts].some((t) => levenshtein(t, key) === 1)) score += 1;
    }
    if (questionConcepts.has(topic.id)) score += 5;
    for (const [concept, topicIds] of Object.entries(CONCEPT_TOPICS)) {
      if (questionConcepts.has(concept) && topicIds.includes(topic.id)) score += 2;
    }
    if (score > 0 && (!best || score > best.score)) best = { topic, score };
  }

  if (!best || best.score < 2) {
    // Hinglish questions that mention projects/AI still deserve a useful pointer.
    if (isHinglish(question) && questionConcepts.has("projects")) {
      const topic = portfolio.assistantAnswers.find((item) => item.id === "devhub");
      if (topic) {
        return {
          answer: `Sandeep ke featured projects: Sandy Mac AI Assistant, PhysioMotion AI aur DevHub AI. ${topic.answer}`,
          source: topic.source,
          sourceLabel: topic.sourceLabel,
          topicId: topic.id,
          mode: "portfolio-search",
        };
      }
    }
    return UNKNOWN;
  }
  return {
    answer: best.topic.answer,
    source: best.topic.source,
    sourceLabel: best.topic.sourceLabel,
    topicId: best.topic.id,
    mode: "portfolio-search",
  };
}

export function suggestedQuestions(): string[] {
  return [
    "What did Sandeep do at Mercor?",
    "What can Sandy do?",
    "Show his agent credential",
    "What is he building now?",
    "Which project shows his backend skills?",
  ];
}

/* ---------- terminal-style portfolio commands (navigation only) ---------- */

export const COMMANDS = [
  "help",
  "whoami",
  "ls",
  "projects",
  "skills",
  "experience",
  "education",
  "certifications",
  "resume",
  "contact",
  "current",
  "clear",
  "cd projects",
  "cd sandy",
  "cd physiomotion",
  "cd devhub",
] as const;

export type CommandResult = AssistantResult & {
  clear?: boolean;
  navigate?: string;
  cwd?: string;
};

const source = (topicId: string) => {
  const topic = portfolio.assistantAnswers.find((item) => item.id === topicId);
  return topic
    ? { source: topic.source, sourceLabel: topic.sourceLabel }
    : { source: "#contact", sourceLabel: "Contact" };
};

function reply(topicId: string | null, answer: string, extra: Partial<CommandResult> = {}): CommandResult {
  return {
    answer,
    topicId,
    mode: "portfolio-search",
    ...(topicId ? source(topicId) : { source: "#contact", sourceLabel: "Contact" }),
    ...extra,
  };
}

export function isCommand(input: string): boolean {
  const first = input.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  return (COMMANDS as readonly string[]).some((c) => c === first || c.startsWith(first + " "));
}

export function runCommand(input: string): CommandResult | null {
  const parts = input.trim().toLowerCase().split(/\s+/);
  const cmd = parts[0];
  const arg = parts[1];

  switch (cmd) {
    case "help":
      return reply(
        null,
        "Commands: help · whoami · ls · projects · skills · experience · education · certifications · resume · contact · current · clear · cd projects|sandy|physiomotion|devhub. Anything else is answered from verified portfolio data."
      );
    case "whoami":
      return reply(
        null,
        `${portfolio.name} — ${portfolio.headline}. ${portfolio.lead}`
      );
    case "ls":
      return reply(null, "projects/  experience  education  certifications  stack  contact  resume.pdf");
    case "projects":
      return reply(null, "Three featured projects: Sandy Mac AI Assistant, PhysioMotion AI, DevHub AI. Type 'cd sandy', 'cd physiomotion' or 'cd devhub', or ask a question about any of them.");
    case "skills":
      return reply("software", "See the Stack section for the full evidence-backed list, or ask about a specific technology.");
    case "experience":
      return reply("mercor", "Mercor AI evaluation work is summarized in the Experience section. Ask 'What did Sandeep do at Mercor?' for details.");
    case "education":
      return reply("education", "B.Tech in Information Technology from Ajay Kumar Garg Engineering College, Ghaziabad, 2021–2025.");
    case "certifications":
      return reply(null, "Verified credentials: Introduction to Agents by Mercor, OpenAI Academy credentials and an IBM certification. Open the Credentials section to verify each one.");
    case "resume":
      return reply(null, `Download the official résumé: ${portfolio.resumePdf}`, {
        source: portfolio.resumePdf,
        sourceLabel: "Official résumé PDF",
      });
    case "contact":
      return reply("contact", `Reach Sandeep at ${portfolio.email}. GitHub and LinkedIn are linked in the contact section.`);
    case "current":
      return reply("current", "Current work is summarized in the Current work section.");
    case "clear":
      return reply(null, "", { clear: true });
    case "cd":
      if (arg === "projects") return reply(null, "projects/ → sandy-mac-ai-assistant, physiomotion-ai, devhub-ai", { cwd: "projects" });
      if (arg === "sandy") return reply(null, "Opening Sandy Mac AI Assistant case study…", { navigate: "/projects/sandy-mac-ai-assistant" });
      if (arg === "physiomotion") return reply(null, "Opening PhysioMotion AI case study…", { navigate: "/projects/physiomotion-ai" });
      if (arg === "devhub") return reply(null, "Opening DevHub AI case study…", { navigate: "/projects/devhub-ai" });
      return reply(null, "Usage: cd projects | cd sandy | cd physiomotion | cd devhub");
    default:
      return null;
  }
}
