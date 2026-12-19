"use client";

import { motion } from "framer-motion";
import { portfolio } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";

export default function Experience() {
  const { experience } = portfolio;
  return (
    <section id="work" className="relative scroll-mt-28 border-y border-white/[0.06] bg-[#0a0e0f] py-20 sm:py-28">
      <div className="container-wide">
        <SectionHeading
          eyebrow="My Work"
          title="Evaluation & technical review"
          description={`${experience.company} — ${experience.title}, ${experience.type}, ${experience.period}. ${experience.intro}`}
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="glass rounded-3xl p-7 sm:p-9">
            <p className="eyebrow">How I work</p>
            <ul className="mt-5 space-y-4">
              {experience.methods.map((method) => (
                <li key={method} className="flex gap-3 text-sm leading-7 text-white/70">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                  {method}
                </li>
              ))}
            </ul>
            <p className="mt-7 border-t border-white/[0.07] pt-6 text-xs leading-6 text-white/70">
              Independent projects are listed separately under Featured projects. No client material
              or private rubric is reproduced.
            </p>
          </div>

          <ol className="relative space-y-4 border-l border-white/10 pl-6">
            {experience.assignments.map((assignment, index) => (
              <motion.li
                key={assignment.name}
                initial={{ opacity: 1, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.05 }}
                className="glass-soft relative rounded-2xl p-6"
              >
                <span className="absolute -left-[31px] top-7 h-2.5 w-2.5 rounded-full border-2 border-[#0a0e0f] bg-emerald-300" />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-base font-semibold text-white">{assignment.heading}</h3>
                  <span className="font-mono text-[10px] text-emerald-200/75">0{index + 1}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-white/70">{assignment.detail}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
