import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { site } from "@/content/site";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${site.name} — AI Evaluator & Full-Stack AI Engineer`,
    template: `%s | ${site.name}`,
  },
  description: site.summary,
  keywords: [
    "AI Evaluator",
    "AI Quality Assurance",
    "LLM Evaluation",
    "Agent Evaluation",
    "Full-Stack AI Engineer",
    "Sandeep Yadav",
  ],
  authors: [{ name: site.name }],
  openGraph: {
    title: `${site.name} — AI Evaluator & Full-Stack AI Engineer`,
    description: site.headline,
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen bg-ink-950 font-sans antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-emerald-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-950"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
