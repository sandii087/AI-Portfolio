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
  ];
}
