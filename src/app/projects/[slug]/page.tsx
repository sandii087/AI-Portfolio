import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { portfolio, projectBySlug } from "@/content/portfolio";

export function generateStaticParams() {
  return portfolio.projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projectBySlug(slug);
  if (!project) return { title: "Project not found" };
  return { title: `${project.title} — Case Study`, description: `${project.problem} ${project.solution}` };
}

const screenshots: Record<string, { src: string; alt: string }> = {
  "physiomotion-ai": {
    src: "/projects/physiomotion-overview.webp",
    alt: "PhysioMotion AI signed-in workspace with movement library and study progress",
  },
  "devhub-ai": {
    src: "/projects/devhub-login.webp",
    alt: "DevHub AI sign-in screen with Google, GitHub and email options",
  },
};

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="border-t border-white/[0.07] py-7 first:border-0 first:pt-0">
      <h2 className="eyebrow">{title}</h2>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-7 text-white/70">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-200" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projectBySlug(slug);
  if (!project) notFound();

  const image = screenshots[project.slug];

  return (
    <>
      <Nav />
      <main id="main" className="relative min-h-screen pt-[76px]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgba(16,185,129,0.08),transparent_38%)]" />
        <div className="container-wide relative py-14 sm:py-20">
          <Link href="/#projects" className="text-sm text-emerald-200/80 hover:text-emerald-100">
            ← Featured projects
          </Link>

          <header className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-200/75">
                Featured case study
              </p>
              <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-white sm:text-6xl">
                {project.title}
              </h1>
              <p className="mt-4 text-lg text-white/70">{project.subtitle}</p>
              <p className="muted mt-6 max-w-2xl">{project.problem}</p>
            </div>
            <aside className="glass rounded-2xl p-6">
              <p className="eyebrow">Status</p>
              <p className="mt-3 font-display text-xl font-semibold text-white">{project.status}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={project.caseStudy} className="btn-ghost !py-2">
                  Case study
                </a>
                {"launch" in project && project.launch && (
                  <a href={project.launch} target="_blank" rel="noopener noreferrer" className="btn-primary !py-2">
                    Launch Application ↗
                  </a>
                )}
                {"demo" in project && project.demo && (
                  <a href={project.demo} target="_blank" rel="noopener noreferrer" className="btn-primary !py-2">
                    Live demo ↗
                  </a>
                )}
                {"repo" in project && project.repo && (
                  <a href={project.repo} target="_blank" rel="noopener noreferrer" className="btn-ghost !py-2">
                    Source ↗
                  </a>
                )}
              </div>
            </aside>
          </header>

          {image && (
            <figure className="glass mt-12 overflow-hidden rounded-3xl">
              <div className="relative aspect-[16/9] bg-[#0d1213]">
                <Image src={image.src} alt={image.alt} fill loading="eager" sizes="100vw" className="object-cover object-top" />
              </div>
              <figcaption className="px-6 py-4 text-xs text-white/70">
                Real application screenshot. Project content status is described below.
              </figcaption>
            </figure>
          )}

          {project.slug === "sandy-mac-ai-assistant" && (
            <div className="glass mt-8 rounded-3xl p-6 sm:p-8">
              <p className="eyebrow">Original sample trace · no device commands executed</p>
              <div className="mt-4 grid gap-3 font-mono text-xs leading-7 text-white/70 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#080c0d] p-4">
                  <p className="text-emerald-200">› Open Finder</p>
                  <p>› parsed: open-app(name=Finder)</p>
                  <p>› allowlist: approved</p>
                  <p className="text-amber-200">› result: timed out (sample)</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#080c0d] p-4">
                  <p className="text-emerald-200">Parser tests: 5/5 pass</p>
                  <p className="mt-2 text-white/70">
                    These test text parsing and boundaries only. macOS UI, permissions and live AI
                    adapters are not verified here.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_0.55fr]">
            <div className="glass rounded-3xl px-7 py-8 sm:px-10">
              <section className="border-b border-white/[0.07] pb-7">
                <h2 className="eyebrow">Contribution</h2>
                <p className="mt-3 text-lg text-white">{project.contribution}</p>
              </section>
              <Block title="Problem and solution" items={[project.problem, project.solution]} />
              <Block title="Architecture" items={project.architecture} />
              <Block title="Features (verified)" items={project.features} />
              <Block title="Test evidence" items={project.testing} />
              <Block title="Outcome" items={[project.outcome]} />
            </div>

            <aside className="space-y-6">
              <div className="glass-soft rounded-2xl p-6">
                <h2 className="eyebrow">Tools</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {project.tools.map((tool) => (
                    <span key={tool} className="tag">
                      {tool}
                    </span>
                  ))}
                </div>
                <h2 className="eyebrow mt-7">Quality check</h2>
                <p className="mt-3 text-sm leading-7 text-white/70">{project.qualityCheck}</p>
              </div>
              <div className="rounded-2xl border border-amber-200/20 bg-amber-200/[0.05] p-6">
                <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-100/80">
                  Limitations
                </h2>
                <ul className="mt-4 space-y-3">
                  {project.limitations.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-6 text-amber-50/75">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-200/70" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>

          <div className="mt-16 flex flex-wrap justify-between gap-4 border-t border-white/[0.07] pt-8">
            <Link href="/lab" className="btn-ghost !py-2.5">
              Explore the Evaluation Lab →
            </Link>
            <Link href="/#contact" className="btn-primary !py-2.5">
              Contact Sandeep →
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
