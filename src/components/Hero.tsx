"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { portfolio } from "@/content/portfolio";

const HeroScene = dynamic(() => import("@/components/HeroScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

const SPECIALIZATIONS = [
  "software engineering",
  "full-stack development",
  "Python backend engineering",
  "AI agents & automation",
  "API integration & databases",
  "AI evaluation & testing",
];

const SOCIALS = [
  { label: "GitHub", href: portfolio.github, handle: "sandii087" },
  { label: "LinkedIn", href: portfolio.linkedin, handle: "sandeep-yadav" },
  { label: "Email", href: `mailto:${portfolio.email}`, handle: portfolio.email },
];

function TypingLine() {
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [text, setText] = useState(SPECIALIZATIONS[0]);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setText(SPECIALIZATIONS[index]);
      return;
    }
    const full = SPECIALIZATIONS[index];
    const timeout = window.setTimeout(
      () => {
        if (!deleting) {
          if (text.length < full.length) setText(full.slice(0, text.length + 1));
          else window.setTimeout(() => setDeleting(true), 1400);
        } else {
          if (text.length > 0) setText(full.slice(0, text.length - 1));
          else {
            setDeleting(false);
            setIndex((i) => (i + 1) % SPECIALIZATIONS.length);
          }
        }
      },
      deleting ? 28 : 55
    );
    return () => window.clearTimeout(timeout);
  }, [text, deleting, index, reducedMotion]);

  return (
    <p className="mt-4 font-mono text-sm text-emerald-200/80" aria-live="polite">
      <span className="text-white/40">⟢</span> {text}
      <span className="ml-0.5 inline-block h-4 w-[7px] animate-pulse bg-emerald-200/70 align-middle" aria-hidden />
    </p>
  );
}

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-[76px]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(45,212,191,0.07),transparent_45%)]" />
      <div className="grid-texture pointer-events-none absolute inset-0" />

      <div className="container-wide relative grid items-center gap-10 py-16 lg:grid-cols-[1fr_0.9fr] lg:gap-8 lg:py-20">
        <div>
          <p className="font-mono text-sm text-emerald-200/70">
            <span className="text-white/40">$</span> whoami
          </p>

          <motion.h1
            initial={false}
            className="mt-6 font-display text-[3.1rem] font-semibold leading-[0.95] tracking-tight text-white sm:text-7xl lg:text-[5.4rem]"
          >
            Sandeep{" "}
            <br />
            Yadav<span className="text-emerald-300">.</span>
          </motion.h1>

          <p className="mt-6 text-lg font-medium text-white/85 sm:text-xl">
            Software Engineer &amp; Applied AI Developer
          </p>

          <TypingLine />

          <p className="mt-6 max-w-xl text-sm leading-7 text-white/65 sm:text-base sm:leading-8">
            I build full-stack software and applied AI systems: Python backends, React frontends,
            REST APIs, relational databases and agent workflows. I care about systems that behave
            predictably under real use, backed by tests and evidence rather than claims.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href="#projects" className="btn-primary">
              View my work <span aria-hidden>↓</span>
            </a>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-assistant"))}
              className="btn-ghost"
            >
              <span className="font-mono text-emerald-200">&gt;_</span> Ask my AI assistant
            </button>
            <a href="#contact" className="btn-ghost">
              Contact me
            </a>
          </div>

          <div className="mt-9 flex flex-col gap-2 text-xs text-white/55 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
            {SOCIALS.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target={social.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={social.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                className="group inline-flex items-center gap-2 hover:text-emerald-100"
              >
                <span className="text-emerald-200/60 transition-colors group-hover:text-emerald-200">
                  {social.label === "GitHub" ? "⌥" : social.label === "LinkedIn" ? "◈" : "✉"}
                </span>
                {social.handle}
              </a>
            ))}
          </div>
        </div>

        <div className="relative h-[340px] w-full sm:h-[420px] lg:h-[560px]" aria-hidden={false}>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_55%_45%,rgba(94,234,212,0.09),transparent_55%)]" />
          <HeroScene />
          <p className="pointer-events-none absolute bottom-2 right-2 font-mono text-[10px] text-white/55">
            move cursor · drag to rotate
          </p>
        </div>
      </div>
    </section>
  );
}
