import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import EvaluationLab from "@/components/EvaluationLab";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Agent Evaluation Lab",
  description:
    "Interactive, deterministic demonstration of AI agent evaluation: tool invocation, evidence, verdicts, and failure modes.",
};

export default function LabPage() {
  return (
    <>
      <Nav />
      <main id="main" className="relative min-h-screen pt-[72px]">
        <div className="radial-glow pointer-events-none absolute inset-0 -top-32" />
        <div className="grid-texture pointer-events-none absolute inset-0" />
        <div className="container-wide relative py-16 sm:py-20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="eyebrow">Interactive demonstration</p>
              <h1 className="section-title mt-4">Evaluation Lab</h1>
            </div>
            <Link href="/#lab" className="btn-ghost !py-2.5">
              ← Back to portfolio
            </Link>
          </div>
          <p className="muted mt-6 max-w-2xl">
            Six synthetic cases cover successful execution, unsupported claims, tool failure, wrong
            conclusions, missing evidence, and unsafe tool invocation. The verdict is computed from a
            rule trace, so every result is reproducible and unit-tested.
          </p>
          <div className="mt-12">
            <EvaluationLab />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
