"use client";

import { motion } from "framer-motion";
import { experience } from "@/content/site";
import SectionHeading from "@/components/SectionHeading";

export default function Experience() {
  return (
    <section id="experience" className="relative border-y border-emerald-300/[0.07] bg-ink-900/40 py-24 sm:py-32">
      <div className="container-wide">
        <SectionHeading
          eyebrow="03 / Evaluation experience"
          title="Evidence-based review, not product theatre"
          description="Remote contract evaluation work. Assignments are described as reviews and judgments — not as software products I developed."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div
            initial={{ opacity: 1, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="glass rounded-3xl p-7 sm:p-9"
          >
            <p className="eyebrow">Remote contract · 2026</p>
            <h3 className="mt-4 font-display text-3xl font-semibold text-white">
              {experience[0].company}
            </h3>
            <p className="mt-2 text-sm font-medium text-emerald-300/90">{experience[0].title}</p>
            <p className="muted mt-6">{experience[0].intro}</p>
            <div className="hairline my-7" />
            <p className="eyebrow">Evaluation methods</p>
            <ul className="mt-4 space-y-3">
              {experience[0].methods.map((method) => (
                <li key={method} className="flex items-start gap-3 text-sm text-emerald-50/75">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  {method}
                </li>
              ))}
            </ul>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            {experience[0].assignments.map((item, i) => (
              <motion.article
                key={item.name}
                initial={{ opacity: 1, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.07 }}
                className="glass-soft rounded-2xl p-6"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-lg font-semibold text-white">{item.name}</h4>
                  <span className="font-mono text-[10px] text-emerald-400/85">0{i + 1}</span>
                </div>
                <p className="mt-4 text-sm leading-7 text-emerald-50/75">{item.detail}</p>
              </motion.article>
            ))}
            <div className="rounded-2xl border border-dashed border-emerald-300/15 p-6 text-sm leading-7 text-emerald-100/75">
              No confidential task content, customer data, proprietary rubrics, or private links are
              reproduced. No formal Quality Lead title is claimed.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
