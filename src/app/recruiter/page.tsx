import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import RecruiterMode from "@/components/RecruiterMode";

export const metadata: Metadata = {
  title: "Recruiter Mode",
  description:
    "Transparent evidence matching between a job description and Sandeep Yadav's verified public portfolio. No ATS score, percentage match or fabricated years.",
  alternates: { canonical: "/recruiter" },
  openGraph: {
    title: "Recruiter Mode | Sandeep Yadav",
    description:
      "Map a job description to documented portfolio evidence and explicit gaps. Transparent evidence matching only — no ATS score or percentage match.",
    url: "/recruiter",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Recruiter Mode | Sandeep Yadav",
    description:
      "Map a job description to documented portfolio evidence and explicit gaps. Transparent evidence matching only — no ATS score or percentage match.",
  },
};

export default function RecruiterPage() {
  return (
    <>
      <Nav />
      <main id="main" className="relative min-h-screen pt-[76px]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_0%,rgba(16,185,129,0.09),transparent_42%)]" />
        <div className="container-wide relative py-14 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">Transparent evidence mapping</p>
              <h1 className="section-title mt-4">Recruiter Mode</h1>
              <p className="muted mt-5 max-w-2xl">
                Map a job description to documented portfolio evidence and explicit gaps. Requirements
                are matched against public projects, credentials and experience; nothing is scored as an
                ATS percentage and input text is never stored.
              </p>
            </div>
            <Link href="/#contact" className="btn-ghost !py-2.5">
              Contact Sandeep →
            </Link>
          </div>
          <div className="mt-12">
            <RecruiterMode />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
