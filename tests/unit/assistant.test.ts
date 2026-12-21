import { describe, expect, it } from "vitest";
import { answerQuestion, suggestedQuestions } from "../../src/lib/assistant";
import { portfolio, uniqueCredentials, verifiedCredentialCount } from "../../src/content/portfolio";

describe("credential deduplication", () => {
  it("counts six distinct verified credentials", () => {
    expect(verifiedCredentialCount).toBe(6);
    expect(uniqueCredentials()).toHaveLength(6);
  });

  it("deduplicates by issuer and credential id without fragments", () => {
    const duplicate = {
      ...portfolio.credentials[3],
      url: portfolio.credentials[3].url.replace(/#.*$/, "#different-fragment"),
    };
    expect(uniqueCredentials([...portfolio.credentials, duplicate])).toHaveLength(6);
  });

  it("keeps the distinct pathway and foundations credentials separate", () => {
    const ids = uniqueCredentials().map((item) => item.credentialId);
    expect(new Set(ids).size).toBe(6);
    expect(ids).toContain("fbfb3f74-ecaf-4ac3-8b0e-aa7ab5172ffe");
    expect(ids).toContain("82638ac6-5d3a-4597-8964-118c3e7f44d8");
    expect(ids).toContain("9ZTP58S9O544");
    expect(ids).toContain("MRC-2026-RPXCAHYD");
  });
});

describe("Sandeep_yadav portfolio assistant", () => {
  it.each([
    ["What did Sandeep do at Mercor?", "Pyramid"],
    ["What can Sandy do?", "allowlisted"],
    ["Show his agent credential", "Introduction to Agents"],
    ["What is he building now?", "December 2026"],
  ])("answers %s from verified data", (question, expected) => {
    const result = answerQuestion(question);
    expect(result.answer).toContain(expected);
    expect(result.mode).toBe("portfolio-search");
  });

  it("always identifies as NEXA, an AI agent, and never invents answers", () => {
    const unknown = answerQuestion("What is his salary at Google?");
    expect(unknown.answer.toLowerCase()).toContain("nexa");
    expect(unknown.answer.toLowerCase()).toContain("agent");
    expect(unknown.answer.toLowerCase()).toContain("don't have verified information");
    for (const question of suggestedQuestions()) {
      expect(answerQuestion(question).answer.toLowerCase()).toContain("nexa");
    }
  });

  it("supports follow-ups using the previous topic", () => {
    const first = answerQuestion("What can Sandy do?");
    const followUp = answerQuestion("tell me more", first.topicId);
    expect(followUp.answer.toLowerCase()).toContain("sandy");
    expect(followUp.topicId).toBe("sandy");
  });

  it("never exposes the removed task count", () => {
    for (const question of [...suggestedQuestions(), "How many tasks did he do?"]) {
      expect(answerQuestion(question).answer).not.toContain("230");
    }
  });
});
