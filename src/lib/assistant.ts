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
    "As an assistant, I don't have verified information about that in Sandeep's portfolio. I can help with his Mercor work, Sandy Mac AI Assistant, projects, credentials, current work, education or contact details.",
  source: "#contact",
  sourceLabel: "Contact",
  topicId: null,
  mode: "portfolio-search",
};

const FOLLOW_UP = /\b(more|detail|details|elaborate|explain|tell me|about that|same|again|and what|what about)\b/i;

export function answerQuestion(
  question: string,
  previousTopicId: string | null = null
): AssistantResult {
  const normalized = question.toLowerCase().trim();
  if (!normalized) return UNKNOWN;

  if (previousTopicId && normalized.length < 60 && FOLLOW_UP.test(normalized)) {
    const topic = portfolio.assistantAnswers.find((item) => item.id === previousTopicId);
    if (topic) {
      return {
        answer: `As an assistant, more on this: ${topic.answer.replace(/^As an assistant, I can (say|share|explain|confirm|point to|describe) that?\s*/i, "")}`,
        source: topic.source,
        sourceLabel: topic.sourceLabel,
        topicId: topic.id,
        mode: "portfolio-search",
      };
    }
  }

  let best: { topic: (typeof portfolio.assistantAnswers)[number]; score: number } | null = null;
  for (const topic of portfolio.assistantAnswers) {
    let score = 0;
    for (const keyword of topic.keywords) {
      if (normalized.includes(keyword.toLowerCase())) score += keyword.length;
    }
    if (score > 0 && (!best || score > best.score)) best = { topic, score };
  }

  if (!best) return UNKNOWN;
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
