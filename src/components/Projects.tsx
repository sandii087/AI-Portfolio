"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { projects } from "@/content/site";
import SectionHeading from "@/components/SectionHeading";

export default function Projects() {
  return (
    <section id="projects" className="container-wide relative py-24 sm:py-32">
      <SectionHeading
        eyebrow="01 / Featured work"
        title="Three projects, built end to end"
        description="Each case study separates implemented work from draft, disabled, or planned capabilities. Screenshots are from the real applications."
      />

      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {projects.map((project, i) => (
          <motion.article
            key={project.slug}
            initial={{ opacity: 1, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55, delay: i * 0.08 }}
            className="glass card-tilt flex flex-col overflow-hidden rounded-3xl"
          >
            <div className="relative h-52 overflow-hidden border-b border-emerald-300/10 bg-ink-900">
              {project.screenshots[0] ? (
                <Image
                  src={project.screenshots[0].src}
                  alt={project.screenshots[0].alt}
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 33vw"
                  className="object-cover object-top opacity-90 transition-transform duration-700 hover:scale-105"
                />
              ) : (
                <div className="grid h-full w-full place-items-center">
                  <div className="text-center">
                    <p className="font-display text-4xl font-semibold text-emerald-300/85">
                      {project.index}
                    </p>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.24em] text-emerald-100/75">
                      Local prototype · no public screenshot
                    </p>
                  </div>
                </div>
              )}
              <span className="absolute left-4 top-4 rounded-full border border-emerald-300/20 bg-ink-950/80 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-emerald-200">
                {project.status}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-6">
              <p className="font-mono text-[11px] text-emerald-400/85">{project.index} / CASE STUDY</p>
              <h3 className="mt-3 font-display text-xl font-semibold text-white">{project.title}</h3>
              <p className="mt-1 text-sm text-emerald-200/75">{project.subtitle}</p>
              <p className="muted mt-4 line-clamp-4">{project.problem}</p>

              <div className="mt-5 flex flex-wrap gap-2">
                {project.tech.slice(0, 5).map((tech) => (
                  <span key={tech} className="tag">
                    {tech}
                  </span>
                ))}
              </div>

              <div className="mt-auto pt-7">
                <div className="flex flex-wrap gap-4 text-sm">
                  <Link
                    href={`/projects/${project.slug}`}
                    className="font-semibold text-emerald-300 underline-offset-4 hover:underline"
                  >
                    Read case study →
                  </Link>
                  {project.github && (
                    <a
                      href={project.github.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-100/75 hover:text-emerald-200"
                    >
                      {project.github.label} ↗
                    </a>
                  )}
                  {project.demo && (
                    <a
                      href={project.demo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-100/75 hover:text-emerald-200"
                    >
                      {project.demo.label} ↗
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      <div className="glass-soft mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-6 py-5">
        <p className="text-sm text-emerald-100/75">
          No other projects are presented. Private or unverified work is labelled, never linked as public.
        </p>
        <Link href="/lab" className="btn-ghost !py-2">
          Inspect the Evaluation Lab →
        </Link>
      </div>
    </section>
  );
}
