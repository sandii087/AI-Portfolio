import type { MetadataRoute } from "next";
import { portfolio } from "@/content/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = portfolio.portfolioUrl.replace(/\/$/, "");
  const updated = new Date("2026-12-21T00:00:00.000Z");
  return [
    { url: `${base}/`, lastModified: updated, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/lab`, lastModified: updated, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/recruiter`, lastModified: updated, changeFrequency: "monthly", priority: 0.8 },
    ...portfolio.projects.map((project) => ({
      url: `${base}/projects/${project.slug}`,
      lastModified: updated,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
