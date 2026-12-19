/** Static, verified FAQ fallback for "Ask Sandeep". No fabricated career claims. */

export type FaqEntry = {
  id: string;
  keywords: string[];
  question: string;
  answer: string;
};

export const UNKNOWN_ANSWER =
  "I don't have a verified answer for that in this portfolio. For specifics, email keeponn87@gmail.com — I'd rather say I don't know than invent a claim.";

export const faq: FaqEntry[] = [
  {
    id: "focus",
    keywords: ["what do you do", "focus", "about you", "summary", "who are you"],
    question: "What do you focus on?",
    answer:
      "I'm an AI evaluator and full-stack AI engineer. My focus is rubric-based evaluation of AI systems, agent/tool-boundary review, and building reliable AI-powered applications. I'm seeking AI Evaluator, AI Agent Evaluation & Quality, and LLM Evaluation roles.",
  },
  {
    id: "mercor",
    keywords: ["mercor", "evaluation experience", "contract", "review work"],
    question: "What AI evaluation work have you done?",
    answer:
      "Remotely, under Mercor contract work in 2026, I completed 230+ Hindi/Hinglish language-evaluation tasks (Project Pyramid), tested interactive widgets for functionality, correctness and responsiveness (Project Goldfish), and reviewed backend record-ownership logic with a six-case evidence write-up (Project Odin). These were evaluation assignments, not products I developed.",
  },
  {
    id: "dawn",
    keywords: ["dawn", "recording", "macos workflow"],
    question: "Did you work on Project Dawn?",
    answer:
      "I completed the Dawn reviewer onboarding and qualification. I don't reproduce any task content, rubric, or private materials from that work.",
  },
  {
    id: "lead",
    keywords: ["lead", "quality lead", "manager", "led a team", "leadership"],
    question: "Were you a Quality Lead?",
    answer:
      "No — I don't claim a formal Quality Lead title or team leadership. I'm positioning myself as a candidate for AI Agent Evaluation and Quality Lead opportunities.",
  },
  {
    id: "certificate",
    keywords: ["certificate", "certification", "mercor course", "introduction to agents", "verify"],
    question: "Tell me about your Mercor certificate.",
    answer:
      "I completed Mercor's 'Introduction to Agents' course on December 17, 2026 — a Certificate of Recognition (ID MRC-2026-RPXCAHYD). The verification page confirms it. I use the exact course title and don't rename it as a professional qualification.",
  },
  {
    id: "projects",
    keywords: ["projects", "featured", "portfolio projects", "three projects"],
    question: "Which projects are featured?",
    answer:
      "Exactly three: PhysioMotion AI (3D anatomy learning with a validated viewer-tool protocol), DevHub AI (collaboration workspace with opt-in AI drafting), and Sandy Mac AI Assistant (Electron desktop assistant with allowlisted command execution).",
  },
  {
    id: "clinical",
    keywords: ["clinical", "medical", "validated", "physio", "diagnosis"],
    question: "Is the PhysioMotion content medically validated?",
    answer:
      "No. PhysioMotion AI is an educational prototype with draft content. It explicitly says it is not medical advice, diagnosis, or treatment, and no animations are clinically validated.",
  },
  {
    id: "private-repo",
    keywords: ["physiomotion github", "private repo", "source code", "sandy repo"],
    question: "Are the project repositories public?",
    answer:
      "DevHub AI has a public repository. PhysioMotion AI's repository is private. Sandy Mac AI Assistant has no public repository — the source is available on request. I don't fabricate links for private work.",
  },
  {
    id: "live",
    keywords: ["live", "deployed", "demo", "onrender", "vercel"],
    question: "Which projects have a working live demo?",
    answer:
      "PhysioMotion AI is reachable at physiomotion-ai-nine.vercel.app. A DevHub demo was documented previously but was not reachable in the latest check, so it isn't presented as a working link here.",
  },
  {
    id: "rag",
    keywords: ["rag", "vector", "agents", "autonomous"],
    question: "Do you claim RAG or autonomous agents?",
    answer:
      "No. I don't claim RAG or autonomous-agent functionality where the code doesn't support it. PhysioMotion has a validated, allowlisted tool protocol; DevHub has opt-in AI drafting; Sandy Mac executes allowlisted commands. Those are the verified capabilities.",
  },
  {
    id: "education",
    keywords: ["education", "degree", "college", "btech", "cgpa"],
    question: "What is your education?",
    answer:
      "B.Tech in Information Technology, Ajay Kumar Garg Engineering College, Ghaziabad, 2021–2025, CGPA 7.17/10.",
  },
  {
    id: "current",
    keywords: ["currently", "working on", "now", "next"],
    question: "What are you working on now?",
    answer:
      "I'm reconciling the local PhysioMotion build with its deployed version, maintaining DevHub AI and its CI, and building this evaluation-focused portfolio locally pending deployment approval.",
  },
  {
    id: "contact",
    keywords: ["contact", "email", "hire", "reach", "github", "linkedin"],
    question: "How can I contact you?",
    answer:
      "Email keeponn87@gmail.com, or use the GitHub and LinkedIn links in the Contact section. This live portfolio is sandeep-ai-portfolio.vercel.app.",
  },
  {
    id: "confidential",
    keywords: ["confidential", "rubric", "client data", "mercor materials", "secrets"],
    question: "Can you share confidential evaluation materials?",
    answer:
      "No. I don't publish proprietary rubrics, client data, private Mercor links, credentials, or unpublished evaluation materials.",
  },
];

export function answerQuestion(question: string): string {
  const normalized = question.toLowerCase().trim();
  if (!normalized) return UNKNOWN_ANSWER;
  let best: { entry: FaqEntry; score: number } | null = null;
  for (const entry of faq) {
    let score = 0;
    for (const keyword of entry.keywords) {
      if (normalized.includes(keyword)) score += keyword.length;
    }
    if (score > 0 && (!best || score > best.score)) best = { entry, score };
  }
  return best ? best.entry.answer : UNKNOWN_ANSWER;
}
