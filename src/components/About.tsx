import { portfolio } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";
import TiltPortrait from "@/components/TiltPortrait";

export default function About() {
  return (
    <section id="about" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="01 // about"
        title="Engineering-first, evidence-backed."
        description="A short introduction, then the work that supports it."
      />
      <div className="mt-12 grid items-start gap-12 lg:grid-cols-[1fr_300px] lg:gap-16">
        <div>
          <p className="text-lg leading-9 text-white/80">{portfolio.lead}</p>
          <p className="mt-6 max-w-2xl text-sm leading-8 text-white/65">{portfolio.summary}</p>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            <div className="glass-soft rounded-2xl p-5">
              <p className="eyebrow">Technical experience</p>
              <p className="mt-3 text-sm leading-7 text-white/70">
                Full-stack development across Python and TypeScript: FastAPI and Node services,
                React interfaces, REST APIs, relational databases and container-ready deployments.
              </p>
            </div>
            <div className="glass-soft rounded-2xl p-5">
              <p className="eyebrow">Current interests</p>
              <p className="mt-3 text-sm leading-7 text-white/70">
                Agentic systems with bounded tool use, deterministic evaluation, and turning
                review findings into reproducible tests.
              </p>
            </div>
          </div>

          <div className="mt-6 glass-soft rounded-2xl p-5">
            <p className="eyebrow">Education &amp; achievements</p>
            <ul className="mt-3 space-y-2 text-sm leading-7 text-white/70">
              <li>B.Tech in Information Technology · Ajay Kumar Garg Engineering College, Ghaziabad · 2021–2025</li>
              <li>Verified credentials from Mercor, OpenAI Academy and IBM (see Credentials)</li>
              <li>AI evaluation and quality assurance at Mercor</li>
            </ul>
          </div>
        </div>

        <TiltPortrait caption={`${portfolio.name} · ${portfolio.location}`} />
      </div>
    </section>
  );
}
