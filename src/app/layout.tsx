import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { portfolio, uniqueCredentials, verifiedCredentialCount } from "@/content/portfolio";
import Assistant from "@/components/Assistant";
import CommandPalette from "@/components/CommandPalette";
import CursorGlow from "@/components/CursorGlow";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const siteUrl = portfolio.portfolioUrl.replace(/\/$/, "");
const siteTitle = `${portfolio.name} — ${portfolio.headline}`;
const ogImage = {
  url: "/og-image.png",
  width: 1200,
  height: 630,
  alt: `${portfolio.name} — ${portfolio.headline} portfolio`,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: portfolio.name,
      jobTitle: portfolio.headline,
      description: portfolio.summary,
      url: siteUrl,
      email: `mailto:${portfolio.email}`,
      address: { "@type": "PostalAddress", addressLocality: portfolio.location },
      sameAs: [portfolio.github, portfolio.linkedin],
      alumniOf: { "@type": "CollegeOrUniversity", name: portfolio.education.school },
      hasCredential: uniqueCredentials().map((credential) => ({
        "@type": "EducationalOccupationalCredential",
        name: credential.title,
        credentialCategory: "certificate",
        recognizedBy: { "@type": "Organization", name: credential.issuer },
        url: credential.url,
      })),
      knowsAbout: [
        "AI agents",
        "Agent evaluation",
        "Full-stack engineering",
        "Python",
        "TypeScript",
        "React",
        "Next.js",
        "FastAPI",
        "PostgreSQL",
        "Model Context Protocol",
        "Rival",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: siteTitle,
      description: portfolio.lead,
      inLanguage: "en",
      author: { "@id": `${siteUrl}/#person` },
    },
    ...portfolio.projects.map((project) => ({
      "@type": "SoftwareSourceCode",
      name: project.title,
      description: `${project.subtitle}. ${project.solution}`,
      url: `${siteUrl}/projects/${project.slug}`,
      ...("repo" in project && project.repo ? { codeRepository: project.repo } : {}),
      author: { "@id": `${siteUrl}/#person` },
      programmingLanguage: project.tools.join(", "),
    })),
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: siteTitle,
    template: `%s | ${portfolio.name}`,
  },
  description: portfolio.lead,
  keywords: [
    "Sandeep Yadav",
    "Software Engineer",
    "Full-Stack Developer",
    "Applied AI",
    "AI Agents",
    "AI Evaluation",
    "Model Context Protocol",
    "MCP",
    "Agent2Agent",
    "A2A",
    "Rival",
    "Recruiter Mode",
    "Python",
    "React",
    "TypeScript",
  ],
  authors: [{ name: portfolio.name, url: siteUrl }],
  creator: portfolio.name,
  alternates: { canonical: "/" },
  openGraph: {
    title: siteTitle,
    description: portfolio.lead,
    type: "website",
    url: siteUrl,
    siteName: `${portfolio.name} — Portfolio`,
    locale: "en_US",
    images: [ogImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: portfolio.lead,
    images: [ogImage.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: { icon: "/images/sandeep-avatar.webp" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`} data-verified-credentials={verifiedCredentialCount}>
      <body className="min-h-screen bg-[#070a0b] font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-emerald-300 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#07100c]"
        >
          Skip to content
        </a>
        {children}
        <CursorGlow />
        <Assistant />
        <CommandPalette />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
