import { portfolio, uniqueCredentials } from "@/content/portfolio";
import { TECHS } from "@/content/tech-stack";

/**
 * Builds a compact, verified knowledge base for the assistant.
 * Only public portfolio content is included: no private Mercor details,
 * no environment values, no internal notes.
 */
export function portfolioKnowledge(): string {
  const lines: string[] = [];

  lines.push(`# Identity`);
  lines.push(`${portfolio.name} — ${portfolio.headline}. Location: ${portfolio.location}.`);
  lines.push(`Summary: ${portfolio.summary}`);
  lines.push(`Public contact: email ${portfolio.email}; GitHub ${portfolio.github}; LinkedIn ${portfolio.linkedin}; portfolio ${portfolio.portfolioUrl}.`);
  lines.push(`Official résumé PDF: ${portfolio.resumePdf}`);

  lines.push(`\n# Projects (case studies are public)`);
  for (const project of portfolio.projects) {
    const extras = [
      "launch" in project && project.launch ? `launch: ${project.launch}` : "",
      "demo" in project && project.demo ? `demo: ${project.demo}` : "",
      "repo" in project && project.repo ? `repo: ${project.repo}` : "",
    ]
      .filter(Boolean)
      .join("; ");
    lines.push(
      `- ${project.title} (${project.subtitle}). Status: ${project.status}. Case study: ${project.caseStudy}.${extras ? " " + extras + "." : ""}`
    );
    lines.push(`  Problem: ${project.problem} Solution: ${project.solution}`);
    lines.push(`  Tools: ${project.tools.join(", ")}.`);
    lines.push(`  Features: ${project.features.join("; ")}.`);
    lines.push(`  Testing: ${project.testing.join("; ")}.`);
    lines.push(`  Quality check: ${project.qualityCheck}`);
    lines.push(`  Limitations: ${project.limitations.join("; ")}`);
  }

  lines.push(`\n# Experience`);
  lines.push(
    `${portfolio.experience.company} — ${portfolio.experience.title} (${portfolio.experience.type}, ${portfolio.experience.period}). ${portfolio.experience.intro}`
  );
  for (const assignment of portfolio.experience.assignments) {
    lines.push(`- ${assignment.heading}: ${assignment.detail}`);
  }

  lines.push(`\n# Education`);
  lines.push(
    `${portfolio.education.degree}, ${portfolio.education.school}, ${portfolio.education.period} (${portfolio.education.score}).`
  );

  lines.push(`\n# Verified credentials`);
  for (const credential of uniqueCredentials()) {
    lines.push(`- ${credential.title} — ${credential.issuer} (${credential.date}). Verify: ${credential.url}`);
  }

  lines.push(`\n# Skills groups`);
  for (const group of portfolio.skillGroups) {
    lines.push(`- ${group.title}: ${group.items.join(", ")}`);
  }

  lines.push(`\n# Technologies used across projects`);
  lines.push(TECHS.map((tech) => tech.name).join(", "));

  lines.push(`\n# Current work (${portfolio.currentWork.date})`);
  lines.push(portfolio.currentWork.active.join("; "));

  lines.push(`\n# Curated Q&A`);
  for (const answer of portfolio.assistantAnswers) {
    lines.push(`- [${answer.id}] ${answer.answer} (source: ${answer.source})`);
  }

  lines.push(`\n# Assistant capabilities and honesty`);
  lines.push("The portfolio exposes 32 typed, allowlisted tools across professional information, project intelligence, recruiter intelligence, interactive portfolio control and AI evaluation.");
  lines.push("Interactive control is limited to allowlisted structured commands; manual user interaction always overrides AI control. No arbitrary JavaScript, shell or URLs are accepted.");
  lines.push("Recruiter matching maps requirements to public evidence and explicit gaps only. It never computes an ATS score, percentage match, ranking or years of experience.");
  lines.push("Rival A2A is integrated only through the official protocol and requires a server-side runtime credential. Never claim a live Rival call unless the response mode says rival.");

  return lines.join("\n");
}
