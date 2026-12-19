import { describe, expect, it } from "vitest";
import { answerQuestion, faq, UNKNOWN_ANSWER } from "../../src/content/faq";

describe("Ask Sandeep static assistant", () => {
  it("answers verified questions", () => {
    expect(answerQuestion("What Mercor evaluations did you complete?")).toContain("230+");
    expect(answerQuestion("Tell me about your certificate")).toContain("Introduction to Agents");
    expect(answerQuestion("Were you a Quality Lead?")).toContain("don't claim");
  });

  it("handles uncertainty instead of fabricating", () => {
    expect(answerQuestion("What was your salary at Google?")).toBe(UNKNOWN_ANSWER);
    expect(answerQuestion("")).toBe(UNKNOWN_ANSWER);
  });

  it("never suggests RAG or clinical validation", () => {
    for (const entry of faq) {
      expect(entry.answer).not.toMatch(/is clinically validated|production-ready|RAG pipeline/i);
    }
  });
});
