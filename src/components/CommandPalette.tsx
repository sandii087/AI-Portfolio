"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { OPEN_COMMAND_PALETTE_EVENT, requestOpenAssistant } from "@/lib/portfolio-controller";

type PaletteItem = {
  label: string;
  hint: string;
  keywords: string;
  href?: string;
  action?: "assistant";
};

const ITEMS: PaletteItem[] = [
  { label: "About", hint: "Section", keywords: "about profile summary who", href: "/#about" },
  { label: "Experience", hint: "Section", keywords: "work mercor experience contract", href: "/#work" },
  { label: "Projects", hint: "Section", keywords: "projects showcase sandy physiomotion devhub", href: "/#projects" },
  { label: "Evaluation Lab", hint: "Page", keywords: "evaluation lab scenarios verdicts traces", href: "/lab" },
  { label: "Recruiter Mode", hint: "Page", keywords: "recruiter job description evidence gaps interview", href: "/recruiter" },
  { label: "Stack", hint: "Section", keywords: "stack skills technology sphere tools", href: "/#stack" },
  { label: "Current work", hint: "Section", keywords: "current now updating", href: "/#current" },
  { label: "Public GitHub activity", hint: "Section", keywords: "github repositories repos activity", href: "/#github" },
  { label: "Credentials", hint: "Section", keywords: "credentials certificates verified", href: "/#credentials" },
  { label: "Education & skills", hint: "Section", keywords: "education degree btech skills", href: "/#skills" },
  { label: "Contact", hint: "Section", keywords: "contact email linkedin phone", href: "/#contact" },
  {
    label: "Sandy Mac AI Assistant — case study",
    hint: "Project",
    keywords: "sandy mac electron desktop case study",
    href: "/projects/sandy-mac-ai-assistant",
  },
  {
    label: "PhysioMotion AI — case study",
    hint: "Project",
    keywords: "physiomotion anatomy 3d case study",
    href: "/projects/physiomotion-ai",
  },
  {
    label: "DevHub AI — case study",
    hint: "Project",
    keywords: "devhub fastapi postgres react case study",
    href: "/projects/devhub-ai",
  },
  {
    label: "Ask the portfolio assistant",
    hint: "Action",
    keywords: "assistant ask question help",
    action: "assistant",
  },
];

function goTo(href: string) {
  if (href.startsWith("/#")) {
    const id = href.slice(2);
    if (window.location.pathname === "/") {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        window.history.replaceState(null, "", `#${id}`);
        return;
      }
    }
    window.location.assign(href);
    return;
  }
  window.location.assign(href);
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ITEMS;
    return ITEMS.filter((item) =>
      `${item.label} ${item.hint} ${item.keywords}`.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (activeIndex >= filtered.length) setActiveIndex(0);
  }, [filtered.length, activeIndex]);

  function choose(item: PaletteItem | undefined) {
    if (!item) return;
    setOpen(false);
    if (item.action === "assistant") {
      requestOpenAssistant();
      return;
    }
    if (item.href) goTo(item.href);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="glass w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl"
      >
        <div className="border-b border-white/[0.07] p-3">
          <label htmlFor="command-palette-input" className="sr-only">
            Search sections, projects and actions
          </label>
          <input
            ref={inputRef}
            id="command-palette-input"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActiveIndex((index) => (filtered.length ? (index + 1) % filtered.length : 0));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((index) =>
                  filtered.length ? (index - 1 + filtered.length) % filtered.length : 0
                );
              } else if (event.key === "Enter") {
                event.preventDefault();
                choose(filtered[activeIndex]);
              } else if (event.key === "Escape") {
                event.preventDefault();
                setOpen(false);
              }
            }}
            placeholder="Jump to a section, project or action…"
            className="w-full rounded-xl border border-white/10 bg-[#070b0c] px-4 py-2.5 font-mono text-xs text-white outline-none placeholder:text-white/45 focus:border-emerald-200/40"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <ul role="listbox" aria-label="Command palette results" className="max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 && (
            <li className="px-3 py-6 text-center font-mono text-xs text-white/45">No matching commands.</li>
          )}
          {filtered.map((item, index) => (
            <li key={`${item.label}-${item.href ?? item.action}`} role="option" aria-selected={index === activeIndex}>
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(item)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${
                  index === activeIndex
                    ? "bg-emerald-200/[0.1] text-emerald-50"
                    : "text-white/70 hover:bg-white/[0.04]"
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-white/40">{item.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2 font-mono text-[10px] text-white/40">
          <span>↑↓ navigate · Enter open · Esc close</span>
          <span>⌘⇧K / Ctrl⇧K</span>
        </div>
      </div>
    </div>
  );
}
