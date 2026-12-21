import type { MetadataRoute } from "next";
import { portfolio } from "@/content/portfolio";

export default function robots(): MetadataRoute.Robots {
  const base = portfolio.portfolioUrl.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
