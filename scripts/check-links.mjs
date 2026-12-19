import { readFileSync } from "node:fs";

const data = JSON.parse(
  readFileSync(new URL("../src/content/portfolio-data.json", import.meta.url), "utf8")
);

const links = [
  ["Portfolio", data.portfolioUrl],
  ["GitHub profile", data.github],
  ...data.projects.map((project) => [`Case study: ${project.title}`, project.caseStudy]),
  ...(data.projects.find((p) => p.slug === "physiomotion-ai")?.demo
    ? [["PhysioMotion live demo", data.projects.find((p) => p.slug === "physiomotion-ai").demo]]
    : []),
  ...(data.projects.find((p) => p.slug === "devhub-ai")?.repo
    ? [["DevHub repository", data.projects.find((p) => p.slug === "devhub-ai").repo]]
    : []),
  ...(data.projects.find((p) => p.slug === "devhub-ai")?.launch
    ? [["DevHub live app", data.projects.find((p) => p.slug === "devhub-ai").launch]]
    : []),
  ...data.credentials.map((credential) => [`Credential: ${credential.title}`, credential.url]),
  ["LinkedIn", data.linkedin],
];

let failures = 0;
for (const [label, url] of links) {
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(45000),
      headers: { "User-Agent": "Mozilla/5.0 (link-check)" },
    });
    const ok = response.ok || [403, 429, 999].includes(response.status);
    console.log(`${ok ? "OK " : "BAD"}  ${String(response.status).padEnd(4)} ${label}`);
    if (!ok) failures++;
  } catch (error) {
    console.log(`BAD  ---- ${label} (${error.message})`);
    failures++;
  }
}
console.log(`\n${links.length - failures}/${links.length} links reachable or known bot-blocked.`);
process.exit(failures ? 1 : 0);
