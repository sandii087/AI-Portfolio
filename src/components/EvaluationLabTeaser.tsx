import Link from "next/link";
import SectionHeading from "@/components/SectionHeading";

const HIGHLIGHTS = [
  {
    title: "Agent behaviour and tool execution",
    detail: "Check what the agent actually did against what it was allowed to do.",
  },
  {
    title: "Hallucination and unsupported claim detection",
    detail: "Flag confident statements that the evidence does not support.",
  },
  {
    title: "Evidence-based evaluation and regression testing",
    detail: "Turn findings into repeatable, deterministic verdicts.",
  },
];

export default function EvaluationLabTeaser() {
  return (
    <section id="lab" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="04 // evaluation"
        title="AI Agent Evaluation Lab"
        description="An interactive demonstration of how I evaluate AI agent reliability, verify tool execution, identify unsupported claims and assess response quality using structured evidence and evaluation rules."
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {HIGHLIGHTS.map((item) => (
          <div key={item.title} className="glass-soft rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-white">{item.title}</h3>
            <p className="mt-2 text-xs leading-6 text-white/60">{item.detail}</p>
          </div>
        ))}
      </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/lab" className="btn-primary">
              Explore Interactive Lab →
            </Link>
            <Link href="/recruiter" className="btn-ghost">
              Recruiter Mode →
            </Link>
          </div>
    </section>
  );
}
