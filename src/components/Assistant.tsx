"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { portfolio } from "@/content/portfolio";
import { runCommand, suggestedQuestions } from "@/lib/assistant";

type Message = {
  role: "user" | "assistant";
  text: string;
  source?: string;
  sourceLabel?: string;
  mode?: "gemini" | "portfolio-search";
  model?: string;
};

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [shortcut, setShortcut] = useState("⌘K");
  useEffect(() => setShortcut(isMac() ? "⌘K" : "Ctrl+K"), []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const combo = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if (combo) {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape" && open) {
        setOpen(false);
        launcherRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Hero button and other components can open the assistant via a custom event.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("open-assistant", onOpen);
    return () => window.removeEventListener("open-assistant", onOpen);
  }, []);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 60);
  }, [open]);

  useEffect(() => {
    historyRef.current?.scrollTo({ top: historyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  function push(message: Message) {
    setMessages((current) => [...current, message]);
  }

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setQuestion("");
    setOpen(true);
    push({ role: "user", text: trimmed });

    // Terminal commands are handled locally; never executed as OS commands.
    const command = runCommand(trimmed);
    if (command) {
      if (command.clear) {
        setMessages([]);
        setTopicId(null);
        return;
      }
      push({ role: "assistant", text: command.answer, source: command.source, sourceLabel: command.sourceLabel });
      if (command.navigate) window.location.href = command.navigate;
      return;
    }

    setBusy(true);
    try {
      const history = messages
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text.slice(0, 240) }));
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, previousTopicId: topicId, history }),
      });
      if (!response.ok) throw new Error("request failed");
      const reply = await response.json();
      push({
        role: "assistant",
        text: reply.answer,
        source: reply.source,
        sourceLabel: reply.sourceLabel,
        mode: reply.mode,
        model: reply.model,
      });
      setTopicId(reply.topicId);
    } catch {
      push({
        role: "assistant",
        text: "I couldn't reach the portfolio search right now. Please try again, or use the contact links.",
        source: "#contact",
        sourceLabel: "Contact",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            aria-label="Sandeep's AI assistant"
            className="glass w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-3xl shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
              <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-emerald-200/30">
                <Image src="/images/sandeep-avatar.webp" alt="" fill sizes="36px" className="object-cover object-top" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold text-white">Sandeep&apos;s AI Assistant</p>
                <p className="truncate text-[11px] text-white/60">
                  <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  Gemini when available · local search fallback
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setTopicId(null);
                }}
                className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 font-mono text-[10px] text-white/60 hover:text-white"
                aria-label="Clear conversation"
              >
                clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 hover:text-white"
              >
                ×
              </button>
            </div>

            <div ref={historyRef} className="max-h-[340px] min-h-[180px] overflow-y-auto px-4 py-4">
              {messages.length === 0 && (
                <div className="space-y-2 font-mono text-xs leading-6 text-white/60">
                  <p className="text-emerald-200/80">$ sandeep --assistant</p>
                  <p>{portfolio.greeting}</p>
                  <p className="text-white/40">Type &apos;help&apos; for commands. Answers come only from verified public portfolio data.</p>
                </div>
              )}
              <div className="space-y-3">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={
                      message.role === "user"
                        ? "ml-auto max-w-[90%] rounded-2xl border border-emerald-200/20 bg-emerald-200/[0.06] p-3"
                        : "max-w-[95%] rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3"
                    }
                  >
                    <p className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-widest text-white/55">
                      {message.role === "user" ? "you" : "assistant"}
                      {message.role === "assistant" && message.mode && (
                        <span
                          className={
                            "rounded-full border px-1.5 py-0.5 tracking-normal " +
                            (message.mode === "gemini"
                              ? "border-emerald-300/40 text-emerald-200/80"
                              : "border-white/15 text-white/45")
                          }
                        >
                          {message.mode === "gemini" ? `gemini · ${message.model ?? "live"}` : "local search"}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-xs leading-6 text-white/80">{message.text}</p>
                    {message.source && (
                      <a
                        href={message.source}
                        className="mt-2 inline-block text-[11px] font-medium text-emerald-200 underline-offset-4 hover:underline"
                      >
                        {message.sourceLabel} →
                      </a>
                    )}
                  </div>
                ))}
                {busy && (
                  <p className="animate-pulse font-mono text-[11px] text-white/50">thinking…</p>
                )}
              </div>
            </div>

            <div className="border-t border-white/[0.07] p-3">
              <div className="mb-3 flex flex-wrap gap-2">
                {suggestedQuestions().slice(0, 3).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => void ask(item)}
                    className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-white/60 hover:border-emerald-200/40 hover:text-white"
                  >
                    {item}
                  </button>
                ))}
              </div>
              <p className="mb-2 text-[10px] leading-4 text-white/40">
                Live AI: questions may be sent to Google&apos;s Gemini API. Otherwise answers come from
                local portfolio search. No data is stored.
              </p>
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void ask(question);
                }}
              >
                <label htmlFor="assistant-input" className="sr-only">
                  Ask Sandeep&apos;s AI assistant a question or type a command
                </label>
                <span className="grid place-items-center font-mono text-sm text-emerald-200/70">&gt;</span>
                <input
                  id="assistant-input"
                  ref={inputRef}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  maxLength={280}
                  placeholder="Ask about work, projects… or type 'help'"
                  className="min-w-0 flex-1 rounded-full border border-white/10 bg-[#070b0c] px-4 py-2.5 font-mono text-xs text-white outline-none placeholder:text-white/55 focus:border-emerald-200/40"
                />
                <button
                  type="submit"
                  disabled={busy || !question.trim()}
                  className="btn-primary !px-4 !py-2 !text-xs disabled:opacity-40"
                >
                  Run
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="group flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full px-3 border border-emerald-200/25 bg-[#0a120f]/95 px-4 py-3 font-mono text-xs font-semibold text-emerald-100 shadow-lg backdrop-blur transition-all hover:border-emerald-200/60 hover:shadow-emerald-300/10"
      >
        <span aria-hidden className="text-emerald-300 transition-transform group-hover:translate-x-0.5">&gt;_</span>
        Ask my assistant
        <kbd aria-hidden className="rounded border border-white/15 px-1.5 py-0.5 text-[9px] text-white/50">{shortcut}</kbd>
      </button>
    </div>
  );
}
