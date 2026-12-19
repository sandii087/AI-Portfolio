import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { projects } from "@/content/site";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return { title: "Project not found" };
  return { title: `${project.title} — Case Study`, description: project.subtitle };
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="border-t border-emerald-300/10 py-7 first:border-0 first:pt-0">
      <h2 className="eyebrow">{title}</h2>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-7 text-emerald-50/75">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  return (
    <>
      <Nav />
      <main id="main" className="relative min-h-screen pt-[72px]">
        <div className="radial-glow pointer-events-none absolute inset-0 -top-32" />
        <div className="container-wide relative py-16 sm:py-20">
          <Link href="/#projects" className="text-sm text-emerald-300/85 hover:text-emerald-200">
            ← All projects
          </Link>

          <header className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <p className="font-mono text-xs text-emerald-400/85">
                {project.index} / FEATURED CASE STUDY
              </p>
              <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-white sm:text-6xl">
                {project.title}
              </h1>
              <p className="mt-4 text-lg text-emerald-200/75">{project.subtitle}</p>
              <p className="muted mt-6 max-w-2xl">{project.problem}</p>
            </div>
            <div className="glass rounded-2xl p-6">
              <p className="eyebrow">Status</p>
              <p className="mt-3 font-display text-xl font-semibold text-white">{project.status}</p>
              <p className="mt-3 text-sm leading-6 text-emerald-50/75">{project.statusNote}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {project.github && (
                  <a href={project.github.url} target="_blank" rel="noopener noreferrer" className="btn-ghost !py-2">
                    {project.github.label} ↗
                  </a>
                )}
                {project.demo && (
                  <a href={project.demo.url} target="_blank" rel="noopener noreferrer" className="btn-primary !py-2">
                    {project.demo.label} ↗
                  </a>
                )}
                {!project.github && (
                  <a href="mailto:keeponn87@gmail.com?subject=Sandy%20Mac%20AI%20Assistant%20source%20access" className="btn-ghost !py-2">
                    Request source access ↗
                  </a>
                )}
              </div>
            </div>
          </header>

          {project.screenshots.length > 0 && (
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {project.screenshots.map((shot) => (
                <figure key={shot.src} className="glass overflow-hidden rounded-2xl">
                  <div className="relative aspect-[16/10] bg-ink-900">
                    <Image
                      src={shot.src}
                      alt={shot.alt}
                      fill
                      loading="eager"
                      sizes="(max-width: 640px) 100vw, 50vw"
                      className="object-cover object-top"
                    />
                  </div>
                  <figcaption className="px-5 py-4 text-xs text-emerald-100/75">
                    {shot.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}

          <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_0.55fr]">
            <div className="glass rounded-3xl px-7 py-8 sm:px-10">
              <section className="border-b border-emerald-300/10 pb-7">
                <h2 className="eyebrow">My role</h2>
                <p className="mt-3 text-lg text-white">{project.role}</p>
              </section>
              <Block title="Architecture" items={project.architecture} />
              <Block title="Main features (verified)" items={project.features} />
              <Block title="Engineering challenges" items={project.challenges} />
              <Block title="Testing strategy" items={project.testing} />
              <Block title="QA considerations" items={project.qa} />
              <Block title="Verified results" items={project.results} />
            </div>

            <aside className="space-y-6">
              <div className="glass-soft rounded-2xl p-6">
                <h2 className="eyebrow">Tech stack</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {project.tech.map((tech) => (
                    <span key={tech} className="tag">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-amber-300/20 bg-amber-400/[0.05] p-6">
                <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-200/90">
                  Boundaries & caveats
                </h2>
                <ul className="mt-4 space-y-3">
                  {project.caveats.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-6 text-amber-50/90">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300/70" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              {project.slug === "sandy-mac-ai-assistant" && (
                <div className="glass-soft rounded-2xl p-6">
                  <h2 className="eyebrow">Test evidence</h2>
                  <p className="mt-3 text-sm text-emerald-50/75">
                    Actual output from <code className="font-mono text-emerald-200">node --test</code>{" "}
                    re-run locally on Node.js 26:
                  </p>
                  <pre className="mt-4 overflow-x-auto rounded-xl bg-ink-950/70 p-4 font-mono text-[11px] leading-5 text-emerald-200/75">
                    {`tests 5\nsuites 0\npass 5\nfail 0\nskipped 0`}
                  </pre>
                  <a
                    href="/projects/sandy-test-output.txt"
                    className="mt-4 inline-block text-xs text-emerald-300/85 underline-offset-4 hover:underline"
                  >
                    View full test output ↗
                  </a>
                </div>
              )}
            </aside>
          </div>

          <div className="mt-16 flex flex-wrap justify-between gap-4 border-t border-emerald-300/10 pt-8">
            <Link href="/#lab" className="btn-ghost !py-2.5">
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
