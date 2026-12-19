import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { portfolio, verifiedCredentialCount } from "@/content/portfolio";
import Assistant from "@/components/Assistant";
import CursorGlow from "@/components/CursorGlow";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${portfolio.name} — ${portfolio.headline}`,
    template: `%s | ${portfolio.name}`,
  },
  description: portfolio.lead,
  keywords: [
    "Sandeep Yadav",
    "Software Engineer",
    "Full-Stack Developer",
    "Applied AI",
    "AI Agents",
    "Python",
    "React",
    "AI Evaluation",
  ],
  authors: [{ name: portfolio.name }],
  openGraph: {
    title: `${portfolio.name} — ${portfolio.headline}`,
    description: portfolio.lead,
    type: "website",
    url: portfolio.portfolioUrl,
  },
  robots: { index: true, follow: true },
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
      </body>
    </html>
  );
}
