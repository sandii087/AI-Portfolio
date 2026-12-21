"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { portfolio } from "@/content/portfolio";
import { runCommand, suggestedQuestions } from "@/lib/assistant";
import { actionSummary, type PortfolioAction } from "@/lib/actions";
import { dispatchPortfolioAction } from "@/lib/portfolio-controller";
import SafeMarkdown from "@/components/SafeMarkdown";
import NexaAvatar from "@/components/NexaAvatar";
import {
  appendTranscript,
  chunkForSpeech,
  collectSpeechResults,
  pickBestVoice,
  sanitizeForSpeech,
  type SpeechResultLike,
} from "@/lib/voice";

type ActivityEvent = {
  step: string;
  status: string;
  detail: string;
  durationMs?: number;
};

type ToolsInfo = {
  registered: number;
  called: string[];
  executions: { tool: string; ok: boolean; durationMs: number }[];
};

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: string;
  sourceLabel?: string;
  mode?: "rival" | "gemini" | "portfolio-search";
  model?: string;
  providerLabel?: string;
  activity?: ActivityEvent[];
  tools?: ToolsInfo;
  actions?: PortfolioAction[];
  error?: boolean;
};

type SpeechRecognitionEventLike = {
  results: ArrayLike<SpeechResultLike>;
  resultIndex?: number;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const statusTone: Record<string, string> = {
  ok: "text-emerald-300",
  failed: "text-rose-300",
  skipped: "text-white/45",
  fallback: "text-amber-200",
  blocked: "text-amber-300",
};

function messageLabel(message: Message): string | null {
  if (message.providerLabel) return message.providerLabel;
  if (message.mode === "gemini") return `gemini · ${message.model ?? "live"}`;
  if (message.mode === "rival") return `rival · ${message.model ?? "A2A"}`;
  if (message.mode === "portfolio-search") return "local search";
  return null;
}

function scrollToSection(target: string) {
  if (window.location.pathname !== "/") {
    window.location.assign(`/#${target}`);
    return;
  }
  const el = document.getElementById(target);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `#${target}`);
  } else {
    window.location.assign(`/#${target}`);
  }
}

function applyAction(action: PortfolioAction): void {
  // Broadcast the validated allowlisted action to subscribing UI components.
  dispatchPortfolioAction(action);
  switch (action.type) {
    case "navigate_portfolio":
      if (action.target.startsWith("/")) window.location.assign(action.target);
      else scrollToSection(action.target);
      break;
    case "open_project_demo":
      window.location.assign(`/projects/${action.project}`);
      break;
    case "highlight_project":
      if (window.location.pathname !== "/") window.location.assign("/#projects");
      else scrollToSection("projects");
      break;
    default:
      break;
  }
}

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lastQuestion, setLastQuestion] = useState("");
  const [voiceOutput, setVoiceOutput] = useState(false);
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [voiceNotice, setVoiceNotice] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shortcut, setShortcut] = useState("⌘K");
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const listeningRef = useRef(false);
  const recognitionSessionRef = useRef(0);
  const voiceNameRef = useRef("");
  const voiceOutputRef = useRef(false);
  const speechQueueRef = useRef<string[]>([]);
  const speechTokenRef = useRef(0);
  const idRef = useRef(0);
  const reducedMotion = useReducedMotion();

  const nextId = () => `m${++idRef.current}`;

  const stopDictation = useCallback(() => {
    recognitionSessionRef.current += 1;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    listeningRef.current = false;
    setListening(false);
    setInterimTranscript("");
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        /* already stopped */
      }
    }
  }, []);

  useEffect(() => setShortcut(isMac() ? "⌘K" : "Ctrl+K"), []);

  // Discover system voices; Chrome populates them asynchronously.
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    setSpeechSupported(true);
    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length === 0) return;
      setVoices(available);
      setVoiceName((current) => {
        if (current && available.some((voice) => voice.name === current)) return current;
        let stored: string | null = null;
        try {
          stored = window.localStorage.getItem("nexa-voice");
        } catch {
          /* storage can be unavailable */
        }
        const storedVoice = stored ? available.find((voice) => voice.name === stored) : undefined;
        return (storedVoice ?? pickBestVoice(available) ?? available[0])?.name ?? current;
      });
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }, []);

  useEffect(() => {
    voiceNameRef.current = voiceName;
  }, [voiceName]);

  useEffect(() => {
    voiceOutputRef.current = voiceOutput;
  }, [voiceOutput]);

  // Closing the assistant always releases the microphone.
  useEffect(() => {
    if (!open) stopDictation();
  }, [open, stopDictation]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape" && open) {
        setOpen(false);
        setExpanded(false);
        launcherRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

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

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      recognitionSessionRef.current += 1;
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      listeningRef.current = false;
      try {
        recognition?.abort?.();
      } catch {
        /* already stopped */
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        speechTokenRef.current += 1;
        speechQueueRef.current = [];
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function push(message: Message) {
    setMessages((current) => [...current, message]);
  }

  function stopSpeaking() {
    speechTokenRef.current += 1;
    speechQueueRef.current = [];
    setSpeaking(false);
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
  }

  function speak(text: string, options: { force?: boolean } = {}) {
    if (!options.force && !voiceOutputRef.current) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    // NEXA must never listen to its own voice.
    stopDictation();
    const chunks = chunkForSpeech(sanitizeForSpeech(text));
    if (chunks.length === 0) return;
    // Cancel anything already playing so utterances never overlap.
    stopSpeaking();
    const token = speechTokenRef.current;
    const synth = window.speechSynthesis;
    speechQueueRef.current = chunks;

    const playNext = () => {
      if (token !== speechTokenRef.current) return;
      const next = speechQueueRef.current.shift();
      if (!next) {
        setSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(next);
      const available = synth.getVoices();
      const voice =
        available.find((entry) => entry.name === voiceNameRef.current) ?? pickBestVoice(available);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = "en-US";
      }
      // Neutral pitch and near-natural pace: no robotic effects.
      utterance.rate = 1.02;
      utterance.pitch = 1;
      utterance.volume = 1;
      utterance.onend = () => {
        if (token === speechTokenRef.current) playNext();
      };
      utterance.onerror = () => {
        if (token !== speechTokenRef.current) return;
        speechQueueRef.current = [];
        setSpeaking(false);
      };
      setSpeaking(true);
      synth.speak(utterance);
    };

    // Defer one tick so Chrome finishes processing cancel() before speaking.
    window.setTimeout(() => {
      if (token === speechTokenRef.current) playNext();
    }, 0);
  }

  function toggleReadAloud() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Browser speech output is not supported in this browser.");
      return;
    }
    const next = !voiceOutput;
    voiceOutputRef.current = next;
    setVoiceOutput(next);
    if (!next) {
      stopSpeaking();
    } else {
      // Short spoken introduction so voice users hear the agent's identity.
      speak("Hi, I'm NEXA, the Intelligent Portfolio Agent. I'll read responses aloud.", {
        force: true,
      });
    }
    setVoiceNotice("");
  }

  function chooseVoice(name: string) {
    voiceNameRef.current = name;
    setVoiceName(name);
    try {
      window.localStorage.setItem("nexa-voice", name);
    } catch {
      /* storage can be unavailable */
    }
  }

  function previewVoice() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setVoiceNotice("Browser speech output is not supported in this browser.");
      return;
    }
    speak("Hi, I'm NEXA. This is a preview of the selected voice.", { force: true });
  }

  function startDictation() {
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceNotice(
        "Voice input is not supported in this browser. Type your question instead — no audio is recorded."
      );
      return;
    }
    // Exactly one recognition session at a time.
    if (recognitionRef.current) {
      stopDictation();
      return;
    }
    // Never listen while NEXA is speaking.
    stopSpeaking();

    const session = recognitionSessionRef.current + 1;
    recognitionSessionRef.current = session;
    const finalized = new Set<number>();
    try {
      const recognition = new Recognition();
      recognitionRef.current = recognition;
      recognition.lang = "en-US";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => {
        if (recognitionSessionRef.current !== session) return;
        listeningRef.current = true;
        setListening(true);
      };
      recognition.onresult = (event) => {
        if (recognitionSessionRef.current !== session) return;
        // Results are cumulative. Commit each final result exactly once and
        // keep interim text as a preview so words are never duplicated.
        const { finals, interim } = collectSpeechResults(event.results, finalized);
        for (const transcript of finals) {
          setQuestion((previous) => appendTranscript(previous, transcript));
        }
        setInterimTranscript(interim);
      };
      recognition.onerror = (event) => {
        if (recognitionSessionRef.current !== session) return;
        const code = event.error ?? "";
        if (code !== "aborted") {
          setVoiceNotice(
            code === "not-allowed" || code === "service-not-allowed"
              ? "Microphone permission was denied or the browser speech service is unavailable. Type your question instead."
              : code === "no-speech"
                ? "No speech was detected. Try again or type your question."
                : "Browser voice input stopped unexpectedly. Type your question instead."
          );
        }
        stopDictation();
      };
      recognition.onend = () => {
        if (recognitionSessionRef.current !== session) return;
        stopDictation();
      };
      recognition.start();
      listeningRef.current = true;
      setListening(true);
      setVoiceNotice("Listening… speak now. Browser speech input may send audio to your browser's speech service.");
    } catch {
      if (recognitionSessionRef.current === session) {
        recognitionSessionRef.current += 1;
        recognitionRef.current = null;
        listeningRef.current = false;
        setListening(false);
        setInterimTranscript("");
        setVoiceNotice("Voice input could not start. Type your question instead.");
      }
    }
  }

  function toggleVoiceInput() {
    if (listeningRef.current || recognitionRef.current) stopDictation();
    else startDictation();
  }

  async function copyMessage(message: Message) {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId((current) => (current === message.id ? null : current)), 1500);
    } catch {
      setCopiedId(null);
    }
  }

  async function submit(raw: string, options: { echoUser?: boolean } = {}) {
    const trimmed = raw.trim();
    if (!trimmed || busy) return;
    // The microphone stops before NEXA answers, so it never hears its own reply.
    if (listeningRef.current || recognitionRef.current) stopDictation();
    const echoUser = options.echoUser ?? true;
    setQuestion("");
    setOpen(true);
    if (echoUser) {
      push({ id: nextId(), role: "user", text: trimmed });
      setLastQuestion(trimmed);
    }

    // Terminal commands are handled locally; never executed as OS commands.
    const command = runCommand(trimmed);
    if (command) {
      if (command.clear) {
        setMessages([]);
        setTopicId(null);
        return;
      }
      push({
        id: nextId(),
        role: "assistant",
        text: command.answer,
        source: command.source,
        sourceLabel: command.sourceLabel,
        mode: "portfolio-search",
        providerLabel: "local command",
      });
      if (command.navigate) window.location.assign(command.navigate);
      return;
    }

    const historyForRequest = messages
      .filter((message) => !message.error && message.providerLabel !== "stopped")
      .slice(-6)
      .map((message) => ({ role: message.role, text: message.text.slice(0, 280) }));

    setBusy(true);
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          previousTopicId: topicId,
          history: historyForRequest,
        }),
        signal: controller.signal,
      });
      const reply = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          typeof reply?.error === "string"
            ? reply.error
            : "The assistant request failed."
        );
      }
      const mode: Message["mode"] =
        reply.mode === "rival" || reply.mode === "gemini" ? reply.mode : "portfolio-search";
      const providerLabel =
        typeof reply.provider?.label === "string"
          ? reply.provider.label
          : mode === "portfolio-search"
            ? "local search"
            : `${mode} · ${reply.model ?? "model"}`;
      const actions = Array.isArray(reply.actions) ? (reply.actions as PortfolioAction[]) : [];
      push({
        id: nextId(),
        role: "assistant",
        text: typeof reply.answer === "string" ? reply.answer : "No answer was returned.",
        source: typeof reply.source === "string" ? reply.source : undefined,
        sourceLabel: typeof reply.sourceLabel === "string" ? reply.sourceLabel : undefined,
        mode,
        model: typeof reply.model === "string" ? reply.model : undefined,
        providerLabel,
        activity: Array.isArray(reply.activity) ? reply.activity : undefined,
        tools: reply.tools && typeof reply.tools === "object" ? reply.tools : undefined,
        actions,
      });
      setTopicId(typeof reply.topicId === "string" ? reply.topicId : null);
      for (const action of actions) applyAction(action);
      if (typeof reply.answer === "string") speak(reply.answer);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        push({
          id: nextId(),
          role: "assistant",
          text: "Request stopped before a response was returned. You can retry the question or ask something else.",
          providerLabel: "stopped",
          source: "#contact",
          sourceLabel: "Contact",
        });
      } else {
        push({
          id: nextId(),
          role: "assistant",
          text:
            error instanceof Error && error.message
              ? `${error.message} You can retry, or use the contact links.`
              : "I couldn't reach NEXA right now. Please try again, or use the contact links.",
          source: "#contact",
          sourceLabel: "Contact",
          providerLabel: "unavailable",
          error: true,
        });
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setBusy(false);
    }
  }

  function stopRequest() {
    controllerRef.current?.abort();
  }

  function retryLast() {
    if (!lastQuestion || busy) return;
    setMessages((current) => {
      const last = current[current.length - 1];
      if (last?.role === "assistant" && (last.error || last.providerLabel === "stopped")) {
        return current.slice(0, -1);
      }
      return current;
    });
    void submit(lastQuestion, { echoUser: false });
  }

  function handleActionNote(): string {
    return "dispatched to page controller for browser-side validation";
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
            aria-label="NEXA assistant"
            className={
              expanded
                ? "glass fixed inset-2 z-[60] flex max-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-3xl shadow-2xl sm:inset-6"
                : "glass flex max-h-[min(640px,calc(100dvh-7rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl shadow-2xl"
            }
          >
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3">
              <NexaAvatar processing={busy} className="h-10 w-10" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold tracking-wide text-white">NEXA</p>
                <p className="truncate text-[10px] text-emerald-200/75">Intelligent Portfolio Agent</p>
                <p className="truncate text-[9px] text-white/50" title="Provider chain is server-side and reported honestly per response">
                  <span className="mr-1 inline-block h-1 w-1 rounded-full bg-emerald-300" />
                  Rival A2A / Gemini when configured · local search fallback
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-label={expanded ? "Minimize NEXA" : "Maximize NEXA"}
                aria-pressed={expanded}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/15 text-xs text-white/65 hover:text-white"
              >
                {expanded ? "⤡" : "⤢"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setTopicId(null);
                }}
                className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 font-mono text-[10px] text-white/60 hover:text-white"
                aria-label="Clear NEXA conversation"
              >
                clear
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close NEXA"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 hover:text-white"
              >
                ×
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-4 py-2">
              <button
                type="button"
                onClick={retryLast}
                disabled={!lastQuestion || busy}
                className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[10px] text-white/65 hover:border-emerald-200/40 hover:text-white disabled:opacity-35"
              >
                ↻ Retry
              </button>
              <button
                type="button"
                onClick={toggleReadAloud}
                aria-pressed={voiceOutput}
                className={`rounded-full border px-2.5 py-1 font-mono text-[10px] ${
                  voiceOutput
                    ? "border-emerald-300/50 text-emerald-200"
                    : "border-white/10 text-white/65 hover:border-emerald-200/40 hover:text-white"
                }`}
              >
                {voiceOutput ? "Speech on" : "Read aloud"}
              </button>
              {busy && (
                <button
                  type="button"
                  onClick={stopRequest}
                  className="rounded-full border border-amber-300/40 px-2.5 py-1 font-mono text-[10px] text-amber-200 hover:bg-amber-300/10"
                >
                  ■ Stop
                </button>
              )}
              <span className="ml-auto font-mono text-[9px] text-white/40">
                {messages.length} msg{messages.length === 1 ? "" : "s"}
              </span>
            </div>

            {speechSupported && (
              <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] px-4 py-2 font-mono text-[10px] text-white/50">
                <span className="uppercase tracking-[0.16em] text-white/40">voice</span>
                <select
                  aria-label="NEXA voice"
                  value={voiceName}
                  onChange={(event) => chooseVoice(event.target.value)}
                  className="min-w-0 max-w-[190px] flex-1 rounded-full border border-white/10 bg-[#0a120f] px-2.5 py-1 text-[10px] text-white/70 outline-none focus:border-emerald-200/40"
                >
                  {voices.length === 0 && <option value="">System default</option>}
                  {voices.map((voice) => (
                    <option
                      key={`${voice.name}-${voice.lang}`}
                      value={voice.name}
                      className="bg-[#0a120f]"
                    >
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={previewVoice}
                  className="rounded-full border border-white/10 px-2.5 py-1 text-white/65 hover:border-emerald-200/40 hover:text-white"
                >
                  ▶ Preview
                </button>
                {speaking && (
                  <button
                    type="button"
                    onClick={stopSpeaking}
                    className="rounded-full border border-amber-300/40 px-2.5 py-1 text-amber-200 hover:bg-amber-300/10"
                  >
                    ■ Stop voice
                  </button>
                )}
              </div>
            )}

            <div
              ref={historyRef}
              className={
                expanded
                  ? "min-h-[180px] flex-1 overflow-y-auto px-4 py-4"
                  : "max-h-[340px] min-h-[180px] overflow-y-auto px-4 py-4"
              }
            >
              {messages.length === 0 && (
                <div className="space-y-2 font-mono text-xs leading-6 text-white/60">
                  <p className="text-emerald-200/80">nexa@portfolio:~$</p>
                  <p>{portfolio.greeting}</p>
                  <p className="text-white/40">
                    Type &apos;help&apos; for commands. Answers come only from verified public portfolio
                    data or a configured provider; the badge shows which one answered.
                  </p>
                </div>
              )}
              <div className="space-y-3">
                {messages.map((message) => {
                  const label = messageLabel(message);
                  return (
                    <div
                      key={message.id}
                      className={
                        message.role === "user"
                          ? "ml-auto max-w-[90%] rounded-2xl border border-emerald-200/20 bg-emerald-200/[0.06] p-3"
                          : "max-w-[97%] rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3"
                      }
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-mono text-[9px] uppercase tracking-widest text-white/55">
                          {message.role === "user" ? "you" : "nexa"}
                        </p>
                        {message.role === "assistant" && label && (
                          <span
                            className={
                              "rounded-full border px-1.5 py-0.5 font-mono text-[9px] tracking-normal " +
                              (message.mode === "gemini" || message.mode === "rival"
                                ? "border-emerald-300/40 text-emerald-200/85"
                                : message.error
                                  ? "border-rose-300/40 text-rose-200/85"
                                  : "border-white/15 text-white/50")
                            }
                          >
                            {label}
                          </span>
                        )}
                        {message.role === "assistant" && (
                          <button
                            type="button"
                            onClick={() => void copyMessage(message)}
                            className="ml-auto rounded border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/50 hover:border-emerald-200/40 hover:text-white"
                            aria-label="Copy NEXA response"
                          >
                            {copiedId === message.id ? "copied" : "copy"}
                          </button>
                        )}
                      </div>
                      <div className="mt-1.5 text-xs leading-6 text-white/80">
                        <SafeMarkdown text={message.text} />
                      </div>
                      {message.source && (
                        <a
                          href={message.source}
                          className="mt-2 inline-block text-[11px] font-medium text-emerald-200 underline-offset-4 hover:underline"
                        >
                          {message.sourceLabel ?? "Source"} →
                        </a>
                      )}
                      {message.actions && message.actions.length > 0 && (
                        <div className="mt-2 rounded-lg border border-emerald-300/15 bg-emerald-300/[0.04] px-2.5 py-2">
                          <p className="font-mono text-[9px] uppercase tracking-widest text-emerald-200/70">
                            Allowlisted page command{message.actions.length === 1 ? "" : "s"}
                          </p>
                          <ul className="mt-1 space-y-0.5 font-mono text-[10px] text-white/65">
                            {message.actions.map((action, index) => (
                              <li key={`${action.type}-${index}`}>
                                {actionSummary(action)} — {handleActionNote()}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {message.activity && message.activity.length > 0 && (
                        <details className="mt-2 rounded-lg border border-white/[0.07] bg-black/20 px-2.5 py-2">
                          <summary className="cursor-pointer font-mono text-[9px] uppercase tracking-widest text-white/55 hover:text-white/80">
                            Activity ({message.activity.length} steps)
                          </summary>
                          <ul className="mt-2 space-y-1.5 font-mono text-[10px] leading-4">
                            {message.activity.map((event, index) => (
                              <li key={`${event.step}-${index}`} className="flex flex-col gap-0.5">
                                <span>
                                  <span className={statusTone[event.status] ?? "text-white/60"}>
                                    [{event.status}]
                                  </span>{" "}
                                  <span className="text-white/75">{event.step}</span>
                                  {typeof event.durationMs === "number" && (
                                    <span className="text-white/35"> · {event.durationMs}ms</span>
                                  )}
                                </span>
                                <span className="text-white/50">{event.detail}</span>
                              </li>
                            ))}
                          </ul>
                          {message.tools && (
                            <p className="mt-2 border-t border-white/[0.06] pt-1.5 font-mono text-[9px] text-white/45">
                              Registry: {message.tools.registered} tools registered · called:{" "}
                              {message.tools.called.length ? message.tools.called.join(", ") : "none"}
                            </p>
                          )}
                        </details>
                      )}
                    </div>
                  );
                })}
                {busy && (
                  <p className="animate-pulse font-mono text-[11px] text-white/50" role="status">
                    NEXA is thinking… (press Stop to cancel)
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-white/[0.07] p-3">
              <div className="mb-2 flex flex-wrap gap-2">
                {suggestedQuestions().slice(0, 3).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => void submit(item)}
                    className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-white/60 hover:border-emerald-200/40 hover:text-white"
                  >
                    {item}
                  </button>
                ))}
              </div>
              <p className="mb-2 text-[10px] leading-4 text-white/40">
                Live AI: questions may be sent to Google&apos;s Gemini API or the configured Rival agent
                when available; otherwise local portfolio search answers. This site does not store the
                conversation. Optional browser voice uses your browser&apos;s speech service.
              </p>
              {voiceNotice && (
                <p role="status" className="mb-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10px] leading-4 text-white/60">
                  {voiceNotice}
                </p>
              )}
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit(question);
                }}
              >
                <label htmlFor="assistant-input" className="sr-only">
                  Ask NEXA a question or type a command
                </label>
                <span className="grid place-items-center font-mono text-sm text-emerald-200/70">&gt;</span>
                <input
                  id="assistant-input"
                  ref={inputRef}
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  maxLength={400}
                  placeholder="Ask NEXA about work, projects… or type 'help'"
                  className="min-w-0 flex-1 rounded-full border border-white/10 bg-[#070b0c] px-4 py-2.5 font-mono text-xs text-white outline-none placeholder:text-white/55 focus:border-emerald-200/40"
                />
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  aria-label={listening ? "Stop voice input" : "Start voice input"}
                  aria-pressed={listening}
                  className={`grid w-9 shrink-0 place-items-center rounded-full border text-sm ${
                    listening
                      ? "border-amber-300/50 text-amber-200"
                      : "border-white/10 text-white/60 hover:border-emerald-200/40 hover:text-white"
                  }`}
                >
                  {listening ? "■" : "🎙"}
                </button>
                <button
                  type="submit"
                  disabled={busy || !question.trim()}
                  className="btn-primary !px-4 !py-2 !text-xs disabled:opacity-40"
                >
                  Run
                </button>
              </form>
              {interimTranscript && (
                <p
                  aria-live="polite"
                  className="mt-2 font-mono text-[10px] italic leading-4 text-emerald-200/60"
                >
                  {interimTranscript}…
                </p>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="group flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-emerald-200/25 bg-[#0a120f]/95 px-4 py-3 font-mono text-xs font-semibold text-emerald-100 shadow-lg backdrop-blur transition-all hover:border-emerald-200/60 hover:shadow-emerald-300/10"
      >
        <NexaAvatar processing={busy} className="h-5 w-5 border-emerald-200/40" />
        Ask NEXA
        <kbd aria-hidden className="rounded border border-white/15 px-1.5 py-0.5 text-[9px] text-white/50">{shortcut}</kbd>
      </button>
    </div>
  );
}
