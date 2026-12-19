import raw from "./portfolio-data.json";

export type Project = (typeof raw.projects)[number];
export type Credential = (typeof raw.credentials)[number];
export type AssistantAnswer = (typeof raw.assistantAnswers)[number];

export const portfolio = raw;

/** Deduplicate by issuer + credential ID without URL fragment. */
export function uniqueCredentials(list: Credential[] = raw.credentials): Credential[] {
  const seen = new Set<string>();
  return list.filter((credential) => {
    const key = `${credential.issuer.toLowerCase()}::${credential.credentialId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const verifiedCredentialCount = uniqueCredentials().length;

export function credentialById(id: string): Credential | undefined {
  return uniqueCredentials().find((credential) => credential.credentialId === id);
}

export function projectBySlug(slug: string): Project | undefined {
  return raw.projects.find((project) => project.slug === slug);
}

export function projectByTitle(title: string): Project | undefined {
  return raw.projects.find((project) => project.title === title);
}
