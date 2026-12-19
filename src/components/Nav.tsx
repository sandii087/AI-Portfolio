"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { site } from "@/content/site";

const links = [
  { href: "#projects", label: "Projects" },
  { href: "#lab", label: "Evaluation Lab" },
  { href: "#experience", label: "Experience" },
  { href: "#work", label: "Current" },
  { href: "#certifications", label: "Certifications" },
  { href: "#skills", label: "Skills" },
  { href: "#contact", label: "Contact" },
];

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-emerald-300/10 bg-ink-950/80 backdrop-blur-xl"
          : "border-b border-transparent"
      }`}
    >
      <nav className="container-wide flex h-[72px] items-center justify-between" aria-label="Primary">
        <a href="#top" className="group flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-300/30 bg-emerald-400/10 font-display text-xs font-bold tracking-widest text-emerald-300 transition-colors group-hover:bg-emerald-400 group-hover:text-ink-950">
            {site.initials}
          </span>
          <span className="hidden font-display text-sm font-semibold tracking-tight text-white sm:block">
            {site.name}
          </span>
          <span className="sr-only"> back to top</span>
        </a>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-2 text-[13px] font-medium text-emerald-50/75 transition-colors hover:bg-emerald-400/10 hover:text-emerald-200"
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <a href={site.resumePdf} className="btn-ghost hidden !px-4 !py-2 sm:inline-flex" download>
            Résumé
          </a>
          <button
            type="button"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-full border border-emerald-300/20 text-emerald-200 lg:hidden"
          >
            <span className="flex flex-col gap-[5px]">
              <span className={`h-px w-4 bg-current transition-transform ${open ? "translate-y-[3px] rotate-45" : ""}`} />
              <span className={`h-px w-4 bg-current transition-opacity ${open ? "opacity-0" : ""}`} />
              <span className={`h-px w-4 bg-current transition-transform ${open ? "-translate-y-[3px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </nav>

      {open && (
        <motion.div
          id="mobile-menu"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-emerald-300/10 bg-ink-950/95 px-5 py-4 backdrop-blur-xl lg:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl bg-white/[0.03] px-4 py-3 text-sm text-emerald-50/80"
              >
                {link.label}
              </a>
            ))}
          </div>
          <a href={site.resumePdf} download className="btn-primary mt-4 w-full">
            Download résumé
          </a>
        </motion.div>
      )}
    </header>
  );
}
