"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { portfolio } from "@/content/portfolio";
import { suggestedQuestions } from "@/lib/assistant";

type Reply = {
  answer: string;
  source: string;
  sourceLabel: string;
  topicId: string | null;
  mode: "portfolio-search";
};

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Reply[]>([]);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (dismissed) return;
    const timer = window.setTimeout(() => setShowGreeting(true), 1500);
    return () => window.clearTimeout(timer);
  }, [dismissed]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && open) {
        setOpen(false);
        setShowGreeting(false);
        launcherRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function close() {
    setOpen(false);
    setShowGreeting(false);
    setDismissed(true);
    launcherRef.current?.focus();
  }

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setQuestion("");
    setOpen(true);
    setShowGreeting(false);
    setBusy(true);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, previousTopicId: topicId }),
      });
      if (!response.ok) throw new Error("request failed");
      const reply = (await response.json()) as Reply;
      setMessages((current) => [...current, reply]);
      setTopicId(reply.topicId);
    } catch {
      setMessages((current) => [
        ...current,
        {
          answer:
            "As an assistant, I couldn't reach the portfolio search right now. Please try again or use the contact links.",
          source: "#contact",
          sourceLabel: "Contact",
          topicId: null,
          mode: "portfolio-search",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {(open || showGreeting) && !dismissed && (
          <motion.section
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            aria-label={`${portfolio.brand} assistant`}
            className={`glass overflow-hidden rounded-3xl shadow-2xl ${
              open ? "w-[min(360px,calc(100vw-2rem))]" : "w-[min(280px,calc(100vw-2rem))]"
            }`}
          >
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-emerald-200/30">
                <Image
                  src="/images/sandeep-avatar.webp"
                  alt="Sandeep Yadav"
                  fill
                  sizes="36px"
                  className="object-cover object-top"
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold text-white">{portfolio.brand}</p>
                <p className="truncate text-[11px] text-white/70">{portfolio.assistantSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close assistant"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="max-h-[320px] overflow-y-auto px-4 py-4">
              {!open && showGreeting && messages.length === 0 ? (
                <div>
                  <p className="text-sm leading-6 text-white/75">{portfolio.greeting}</p>
                  <p className="mt-2 text-[11px] text-emerald-100/75">
                    Portfolio search · answers come only from verified public portfolio data.
                  </p>
                  <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="mt-3 text-xs font-semibold text-emerald-200 underline-offset-4 hover:underline"
                  >
                    Ask a question
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.length === 0 && (
                    <p className="text-[11px] text-emerald-100/75">
                      Portfolio search · no live AI provider is configured.
                    </p>
                  )}
                  {messages.map((message, index) => (
                    <div key={index} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
                      <p className="text-xs leading-6 text-white/75">{message.answer}</p>
                      <a
                        href={message.source}
                        className="mt-2 inline-block text-[11px] font-medium text-emerald-200 underline-offset-4 hover:underline"
                      >
                        {message.sourceLabel} →
                      </a>
                    </div>
                  ))}
                  {busy && <p className="text-xs text-white/70">Searching the portfolio…</p>}
                </div>
              )}
            </div>

            {open && (
              <div className="border-t border-white/[0.07] p-3">
                <div className="mb-3 flex flex-wrap gap-2">
                  {suggestedQuestions().map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => void ask(item)}
                      className="rounded-full border border-white/12 px-3 py-1.5 text-[10px] text-white/70 hover:border-emerald-200/40 hover:text-white"
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <form
                  className="flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void ask(question);
                  }}
                >
                  <label htmlFor="assistant-input" className="sr-only">
                    Ask the {portfolio.brand} assistant a question
                  </label>
                  <input
                    id="assistant-input"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    maxLength={280}
                    placeholder="Ask about work, projects, credentials…"
                    className="min-w-0 flex-1 rounded-full border border-white/12 bg-[#070b0c] px-4 py-2.5 text-xs text-white outline-none placeholder:text-white/70 focus:border-emerald-200/40"
                  />
                  <button type="submit" disabled={busy || !question.trim()} className="btn-primary !px-4 !py-2 !text-xs disabled:opacity-40">
                    Ask
                  </button>
                </form>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setShowGreeting(false);
          setDismissed(false);
        }}
        aria-expanded={open}
        aria-label={open ? "Close Sandeep_yadav assistant" : "Open Sandeep_yadav assistant"}
        className="flex items-center gap-2 rounded-full border border-emerald-200/30 bg-[#0c1412] px-4 py-3 text-xs font-semibold text-emerald-100 shadow-lg hover:border-emerald-200/60"
      >
        <span className="relative h-6 w-6 overflow-hidden rounded-full">
          <Image src="/images/sandeep-avatar.webp" alt="" fill sizes="24px" className="object-cover object-top" />
        </span>
        {portfolio.brand}
      </button>
    </div>
  );
}
