"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import SectionHeading from "@/components/SectionHeading";
import { faq } from "@/content/faq";

type Message = { role: "user" | "assistant"; text: string };

export default function AskSandeep() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  async function ask(q: string) {
    const trimmed = q.trim();
    if (!trimmed || loading) return;
    setQuestion("");
    setMessages((m) => [...m, { role: "user", text: trimmed }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = (await res.json()) as { answer?: string };
      setMessages((m) => [
        ...m,
        { role: "assistant", text: data.answer ?? "No verified answer was returned." },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: "The assistant is temporarily unavailable. Please email keeponn87@gmail.com.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="ask" className="relative border-y border-emerald-300/[0.07] bg-ink-900/40 py-24 sm:py-32">
      <div className="container-wide">
        <SectionHeading
          eyebrow="07 / Ask Sandeep"
          title="Answers grounded in verified information"
          description="Static FAQ mode: no external model, no API key, no personal data beyond what is already public on this site. Unknown questions are answered with uncertainty."
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="glass flex min-h-[380px] flex-col rounded-3xl p-6 sm:p-8">
            <div className="flex-1 space-y-4">
              {messages.length === 0 ? (
                <div className="grid h-full place-items-center text-center">
                  <div>
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-emerald-300/25 bg-emerald-400/10 font-display text-sm font-bold text-emerald-300">
                      {faq.length}
                    </span>
                    <p className="mt-4 text-sm text-emerald-50/75">
                      {faq.length} verified answers available. Ask a question below.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                      m.role === "user"
                        ? "ml-auto bg-emerald-400/15 text-emerald-50"
                        : "border border-emerald-300/10 bg-white/[0.03] text-emerald-50/75"
                    }`}
                  >
                    <p className="mb-1 font-mono text-[9px] uppercase tracking-widest opacity-50">
                      {m.role === "user" ? "You" : "Sandeep · verified FAQ"}
                    </p>
                    {m.text}
                  </motion.div>
                ))
              )}
              {loading && <p className="text-xs text-emerald-300/85">Looking up a verified answer…</p>}
            </div>

            <form
              className="mt-6 flex gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void ask(question);
              }}
            >
              <label htmlFor="ask-input" className="sr-only">
                Ask a question about Sandeep&apos;s verified experience
              </label>
              <input
                id="ask-input"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={280}
                placeholder="e.g. What Mercor evaluations did you complete?"
                className="min-w-0 flex-1 rounded-full border border-emerald-300/15 bg-ink-950/70 px-5 py-3 text-sm text-white outline-none placeholder:text-emerald-100/75 focus:border-emerald-300/50"
              />
              <button type="submit" disabled={loading || !question.trim()} className="btn-primary disabled:opacity-40">
                Ask
              </button>
            </form>
          </div>

          <div className="space-y-3">
            <p className="eyebrow">Suggested questions</p>
            {faq.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void ask(item.question)}
                className="glass-soft block w-full rounded-xl px-4 py-3 text-left text-sm text-emerald-50/75 transition-colors hover:border-emerald-300/30 hover:text-white"
              >
                {item.question}
              </button>
            ))}
            <p className="pt-3 text-[11px] leading-5 text-emerald-100/75">
              For anything not covered, the assistant says it does not know. No invented career claims.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
