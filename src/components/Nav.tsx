"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { portfolio } from "@/content/portfolio";
import { openCommandPalette } from "@/lib/portfolio-controller";

const links = [
  { href: "/#about", label: "about", index: "01" },
  { href: "/#work", label: "experience", index: "02" },
  { href: "/#projects", label: "projects", index: "03" },
  { href: "/lab", label: "evaluation lab", index: "04" },
  { href: "/recruiter", label: "recruiter mode", index: "05" },
  { href: "/#stack", label: "stack", index: "06" },
  { href: "/#credentials", label: "credentials", index: "07" },
  { href: "/#contact", label: "contact", index: "08" },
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
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/[0.07] bg-[#080b0c]/85 backdrop-blur-xl"
          : "border-b border-transparent"
      }`}
    >
      <nav className="container-wide flex h-[76px] items-center justify-between" aria-label="Primary">
        <Link href="/#top" className="group flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-300/25 bg-emerald-300/[0.08] font-display text-xs font-bold tracking-widest text-emerald-200 transition-colors group-hover:bg-emerald-300 group-hover:text-[#07100c]">
            SY
          </span>
          <span className="hidden font-display text-sm font-semibold tracking-tight text-white sm:block">
            {portfolio.name}
          </span>
        </Link>

        <div className="hidden items-center gap-1 xl:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3 py-2 font-mono text-[11.5px] font-medium text-white/70 transition-colors hover:bg-emerald-300/[0.08] hover:text-emerald-100"
            >
              <span className="text-emerald-200/70">{link.index}.</span> {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Open command palette ⌘⇧K"
            title="Command palette (Ctrl/⌘ + Shift + K)"
            className="hidden h-9 items-center gap-1 rounded-full border border-white/10 px-3 font-mono text-[10px] text-white/55 transition-colors hover:border-emerald-200/40 hover:text-emerald-100 sm:inline-flex"
          >
            ⌘⇧K
          </button>
          <a href={portfolio.resumePdf} download className="btn-primary hidden !px-4 !py-2 sm:inline-flex">
            Résumé ↓
          </a>
          <button
            type="button"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-emerald-100 xl:hidden"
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
          className="border-t border-white/10 bg-[#080b0c]/95 px-5 py-4 backdrop-blur-xl xl:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl bg-white/[0.04] px-4 py-3 text-sm text-white/75"
              >
                {link.label}
              </a>
            ))}
          </div>
          <a href={portfolio.resumePdf} download className="btn-primary mt-4 w-full">
            Download résumé
          </a>
        </motion.div>
      )}
    </header>
  );
}
