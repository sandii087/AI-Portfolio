import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ROLE_PRESETS,
  assessRequirement,
  evidenceToMarkdown,
  extractRequirements,
  generateInterviewQuestions,
  getEvidenceForText,
  identifyEvidenceGaps,
  matchJobDescription,
  presetById,
  professionalSummary,
  skillEvidence,
} from "@/lib/recruiter";

describe("recruiter evidence rules", () => {
  it("provides eight distinct bounded role presets", () => {
    expect(ROLE_PRESETS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(ROLE_PRESETS.map((preset) => preset.id)).size).toBe(ROLE_PRESETS.length);
    for (const preset of ROLE_PRESETS) {
      expect(preset.label.length).toBeGreaterThan(2);
      expect(preset.requirements.length).toBeGreaterThanOrEqual(4);
      expect(presetById(preset.id)).toEqual(preset);
    }
    expect(presetById("unknown-role")).toBeUndefined();
  });

  it("extracts deduplicated requirements from lines, bullets and sentences", () => {
    const jd =
      "About the role: build APIs.\n• Python and FastAPI experience\n- Python and FastAPI experience\n* React frontend\nWe value automated testing. We value automated testing.";
    const requirements = extractRequirements(jd, 12);
    expect(requirements).toContain("Python and FastAPI experience");
    expect(requirements).toContain("React frontend");
    expect(requirements.length).toBeLessThanOrEqual(12);
    expect(new Set(requirements.map((item) => item.toLowerCase())).size).toBe(requirements.length);
    expect(extractRequirements("a\nb\nc\nd", 2)).toEqual([]);
    expect(
      extractRequirements(
        "Python backend development\nReact frontend development\nPostgreSQL data modelling\nDocker deployment workflows",
        2
      )
    ).toEqual(["Python backend development", "React frontend development"]);
  });

  it("finds documented evidence only for matching skills", () => {
    const python = getEvidenceForText("Strong Python and FastAPI backend experience");
    expect(python.matchedKeywords).toContain("python");
    expect(python.matchedKeywords).toContain("fastapi");
    expect(python.evidence.length).toBeGreaterThan(0);
    expect(python.evidence[0].source).toMatch(/^\/(projects|lab|#)/);

    const unknown = getEvidenceForText("Underwater basket weaving on Mars");
    expect(unknown.matchedKeywords).toEqual([]);
    expect(unknown.evidence).toEqual([]);
  });

  it("reports explicit gaps for years, cloud orchestration, training and clinical claims", () => {
    expect(assessRequirement("8+ years of experience as a principal engineer").gap).toMatch(
      /years-of-experience/i
    );
    expect(assessRequirement("Kubernetes and Terraform on AWS").gap).toMatch(/cloud or orchestration/i);
    expect(assessRequirement("Fine-tuning PyTorch models").gap).toMatch(/training or fine-tuning/i);
    expect(assessRequirement("HIPAA clinical validation").gap).toMatch(/clinical/i);
    const unknown = assessRequirement("Quantum basket weaving");
    expect(unknown.status).toBe("insufficient-evidence");
    expect(unknown.gap).toMatch(/No matching verified evidence/i);
  });

  it("marks documented requirements and keeps gaps transparent", () => {
    const assessment = assessRequirement("Python and PostgreSQL");
    expect(assessment.status).toBe("documented");
    expect(assessment.evidence.length).toBeGreaterThan(0);
    expect(assessment.matchedKeywords).toEqual(expect.arrayContaining(["python", "databases"]));
  });
});

describe("transparent job-description matching", () => {
  it("maps requirements to evidence without ATS scores or percentages", () => {
    const jd = [
      "We need a software engineer with Python and FastAPI experience.",
      "React and TypeScript for the interface.",
      "PostgreSQL and SQL experience.",
      "Kubernetes and AWS deployment experience is a plus.",
    ].join("\n");
    const result = matchJobDescription(jd);
    expect(result.requirements.length).toBeGreaterThanOrEqual(4);
    expect(result.documentedCount + result.gapCount).toBe(result.requirements.length);
    expect(result.documentedCount).toBeGreaterThan(0);
    expect(result.gapCount).toBeGreaterThan(0);
    expect(result.disclosure).toMatch(/No ATS score, percentage match, ranking or hiring prediction/i);
    expect(result.summary).not.toMatch(/\d+\s*%/);
    const serialized = JSON.stringify(result);
    expect(serialized).not.toMatch(/atsScore|matchPercentage|rankingScore|percentMatch/i);
    expect(serialized).not.toMatch(/\b\d+\s*%\b/);
    expect(result.notes.join(" ")).toMatch(/Absence of evidence.*not proof/i);
    expect(result.interviewQuestions).toHaveLength(5);
    for (const question of result.interviewQuestions) {
      expect(question.question.length).toBeGreaterThan(20);
      expect(question.rationale.length).toBeGreaterThan(10);
      expect(question.source).toMatch(/^\/(projects|lab|#)/);
    }
  });

  it("combines role presets with pasted requirements and flags gaps", () => {
    const result = matchJobDescription("Kubernetes and model fine-tuning", "ai-agent-engineer");
    expect(result.preset?.id).toBe("ai-agent-engineer");
    expect(result.requirements.length).toBeGreaterThanOrEqual(6);
    expect(result.gapCount).toBeGreaterThan(0);
    expect(result.documentedCount + result.gapCount).toBe(result.requirements.length);
    expect(result.summary).toMatch(/Mercor assignments were contract evaluation/i);
  });

  it("does not invent evidence or requirements for empty input", () => {
    const result = matchJobDescription("");
    expect(result.requirements).toEqual([]);
    expect(result.documentedCount).toBe(0);
    expect(result.gapCount).toBe(0);
    expect(result.summary).toMatch(/No requirements were extracted/i);
  });

  it("marks missing evidence without claiming the person lacks the skill", () => {
    const result = matchJobDescription("Quantum basket weaving\nPython", "software-engineer");
    const unknownEntry = result.requirements.find((item) => item.requirement.includes("Quantum"));
    expect(unknownEntry?.status).toBe("insufficient-evidence");
    expect(unknownEntry?.gap).toMatch(/No matching verified evidence/i);
    expect(result.notes.join(" ")).toMatch(/not proof that a skill is absent/i);
  });

  it("supports skill evidence lookups and evidence gap identification", () => {
    const postgres = skillEvidence("PostgreSQL");
    expect(postgres.status).toBe("documented");
    expect(postgres.evidence.length).toBeGreaterThan(0);

    const gaps = identifyEvidenceGaps(["Python", "Kubernetes", "Quantum basket weaving"]);
    expect(gaps.documented.map((item) => item.requirement)).toContain("Python");
    expect(gaps.gaps.map((item) => item.requirement)).toEqual(
      expect.arrayContaining(["Kubernetes", "Quantum basket weaving"])
    );
    expect(gaps.note).toMatch(/not a judgment about the person/i);
  });

  it("generates bounded interview questions tied to evidence", () => {
    const defaults = generateInterviewQuestions({});
    expect(defaults.length).toBe(5);
    const many = generateInterviewQuestions({ role: "Backend engineer", focus: "security", count: 99 });
    expect(many.length).toBeLessThanOrEqual(10);
    expect(many.some((item) => item.focus === "Tool verification")).toBe(true);
    const few = generateInterviewQuestions({ role: "AI agent evaluation", count: 1 });
    expect(few.length).toBe(3);
    for (const item of many) {
      expect(item.source).toMatch(/^\/(projects|lab|#)/);
    }
  });

  it("builds verified summaries without invented tenure or metrics", () => {
    for (const audience of ["recruiter", "engineer", "general"] as const) {
      for (const length of ["short", "medium"] as const) {
        const summary = professionalSummary(audience, length);
        expect(summary.length).toBeGreaterThan(80);
        expect(summary).toMatch(/Sandeep Yadav/);
        expect(summary).not.toMatch(/\b\d+\+?\s*years?\b/i);
        expect(summary).not.toMatch(/\d+\s*%/);
      }
    }
    expect(professionalSummary("recruiter", "medium")).toMatch(/6 verified credentials/);
    expect(professionalSummary("recruiter", "medium")).toMatch(/No years-of-experience total/i);
    expect(professionalSummary("general", "medium")).toMatch(/Varanasi/);
  });

  it("exports a deterministic markdown evidence brief with escaped table pipes", () => {
    const result = matchJobDescription("Python | FastAPI\nKubernetes", "ai-agent-engineer");
    const markdown = evidenceToMarkdown(result);
    expect(markdown).toMatch(/^# Evidence brief — Sandeep Yadav/);
    expect(markdown).toMatch(/\| Requirement \| Status \| Documented evidence \| Gap \|/);
    expect(markdown).toMatch(/Python \/ FastAPI/);
    expect(markdown).toMatch(/No ATS score/i);
    expect(evidenceToMarkdown(result)).toBe(markdown);
  });
});
