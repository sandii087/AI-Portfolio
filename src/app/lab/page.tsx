import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import EvaluationLab from "@/components/EvaluationLab";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Evaluation Lab",
  description:
    "Inspect deterministic agent-evaluation verdicts across 24 synthetic scenarios: request, tool action, evidence, rule trace and outcome.",
  alternates: { canonical: "/lab" },
  openGraph: {
    title: "Evaluation Lab | Sandeep Yadav",
    description:
      "Inspect deterministic agent-evaluation verdicts across 24 synthetic scenarios: request, tool action, evidence and outcome.",
    url: "/lab",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Evaluation Lab | Sandeep Yadav",
    description:
      "Inspect deterministic agent-evaluation verdicts across 24 synthetic scenarios: request, tool action, evidence and outcome.",
  },
};

export default function LabPage() {
  return (
    <>
      <Nav />
      <main id="main" className="relative min-h-screen pt-[76px]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_10%,rgba(16,185,129,0.09),transparent_40%)]" />
        <div className="container-wide relative py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="eyebrow">Interactive demonstration</p>
              <h1 className="section-title mt-4">Evaluation Lab</h1>
              <p className="muted mt-5 max-w-2xl">
                24 synthetic cases trace how an answer is checked against evidence. Verdicts come
                from fixed rules, so the same scenario always produces the same result.
              </p>
            </div>
            <Link href="/#lab" className="btn-ghost !py-2.5">
              ← Back to portfolio
            </Link>
          </div>
          <div className="mt-12">
            <EvaluationLab />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
