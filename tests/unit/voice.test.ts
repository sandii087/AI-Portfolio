import { describe, expect, it } from "vitest";
import {
  appendTranscript,
  chunkForSpeech,
  collectSpeechResults,
  normalizeSpeechText,
  pickBestVoice,
  sanitizeForSpeech,
  scoreVoice,
  type SpeechResultLike,
} from "@/lib/voice";

function result(transcript: string, isFinal: boolean): SpeechResultLike {
  return Object.assign([{ transcript }], { isFinal });
}

describe("normalizeSpeechText", () => {
  it("collapses whitespace and trims", () => {
    expect(normalizeSpeechText("  hello   world \n")).toBe("hello world");
  });
});

describe("collectSpeechResults", () => {
  it("commits cumulative final results exactly once", () => {
    const finalized = new Set<number>();
    const first = collectSpeechResults([result("hello", true)], finalized);
    expect(first.finals).toEqual(["hello"]);

    // The engine re-sends the same final alongside a new one.
    const second = collectSpeechResults(
      [result("hello", true), result("world", true)],
      finalized
    );
    expect(second.finals).toEqual(["world"]);
  });

  it("treats interim text as replaceable preview, never appended", () => {
    const finalized = new Set<number>();
    const first = collectSpeechResults([result("hel", false)], finalized);
    expect(first).toMatchObject({ finals: [], interim: "hel" });

    const second = collectSpeechResults([result("hello wor", false)], finalized);
    expect(second).toMatchObject({ finals: [], interim: "hello wor" });
  });

  it("promotes an interim result to final without duplication", () => {
    const finalized = new Set<number>();
    collectSpeechResults([result("hello", false)], finalized);
    const final = collectSpeechResults([result("hello", true)], finalized);
    expect(final.finals).toEqual(["hello"]);
    expect(final.interim).toBe("");

    const repeat = collectSpeechResults([result("hello", true)], finalized);
    expect(repeat.finals).toEqual([]);
  });

  it("joins multiple interim results and ignores empty transcripts", () => {
    const batch = collectSpeechResults(
      [result("one", false), result("", false), result("two", false)],
      new Set()
    );
    expect(batch.interim).toBe("one two");
  });
});

describe("appendTranscript", () => {
  it("appends new dictation with a single space", () => {
    expect(appendTranscript("hello", "world")).toBe("hello world");
    expect(appendTranscript("", "hello")).toBe("hello");
  });

  it("does not repeat an already committed tail", () => {
    expect(appendTranscript("hello world", "world")).toBe("hello world");
    expect(appendTranscript("hello world", "Hello World")).toBe("hello world");
  });

  it("ignores blank additions", () => {
    expect(appendTranscript("hello", "   ")).toBe("hello");
  });
});

describe("pickBestVoice", () => {
  const voices = [
    { name: "Albert", lang: "en-US", localService: true },
    { name: "Samantha", lang: "en-US", localService: true },
    { name: "Google US English", lang: "en-US", localService: false },
    { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US" },
    { name: "Thomas", lang: "fr-FR", localService: true },
  ];

  it("prefers a natural English voice and avoids robotic ones", () => {
    expect(pickBestVoice(voices)?.name).toContain("Aria");
  });

  it("ignores non-English voices", () => {
    expect(scoreVoice({ name: "Thomas", lang: "fr-FR" })).toBe(-100);
    expect(pickBestVoice([{ name: "Thomas", lang: "fr-FR" }])).toBeNull();
  });

  it("penalizes novelty voices", () => {
    expect(scoreVoice({ name: "Zarvox", lang: "en-US" })).toBeLessThan(
      scoreVoice({ name: "Samantha", lang: "en-US" })
    );
  });

  it("returns null for an empty list", () => {
    expect(pickBestVoice([])).toBeNull();
  });
});

describe("sanitizeForSpeech", () => {
  it("removes markdown and code while keeping prose", () => {
    const cleaned = sanitizeForSpeech(
      "## Summary\n\n**Great** work on `actions.ts`.\n\n```ts\nconst x = 1;\n```\n\n- next item"
    );
    expect(cleaned).toContain("Summary");
    expect(cleaned).toContain("Great work on actions.ts.");
    expect(cleaned).toContain("(code)");
    expect(cleaned).toContain("next item");
    expect(cleaned).not.toContain("```");
    expect(cleaned).not.toContain("##");
  });

  it("drops link targets but keeps labels", () => {
    expect(sanitizeForSpeech("See [the report](https://example.com/x) now.")).toBe(
      "See the report now."
    );
    expect(sanitizeForSpeech("Read https://example.com for more.")).toBe("Read link for more.");
  });

  it("expands abbreviations that TTS would mangle", () => {
    const cleaned = sanitizeForSpeech("NEXA uses MCP, A2A, FastAPI and PostgreSQL.");
    expect(cleaned).toContain("Nexa");
    expect(cleaned).toContain("M C P");
    expect(cleaned).toContain("A to A");
    expect(cleaned).toContain("Fast A P I");
    expect(cleaned).toContain("Postgres Q L");
  });

  it("normalizes whitespace and punctuation spacing", () => {
    expect(sanitizeForSpeech("Hello   world ,  again !")).toBe("Hello world, again!");
  });
});

describe("chunkForSpeech", () => {
  it("returns no chunks for empty text", () => {
    expect(chunkForSpeech("   ")).toEqual([]);
  });

  it("groups short sentences and keeps punctuation", () => {
    const chunks = chunkForSpeech("First sentence. Second sentence! Third?");
    expect(chunks).toEqual(["First sentence. Second sentence! Third?"]);
  });

  it("honours the maximum length", () => {
    const text = "One two three four five six seven eight nine ten. ".repeat(12);
    const chunks = chunkForSpeech(text, 60);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(60);
      expect(chunk.trim()).toBe(chunk);
    }
    expect(chunks.join(" ")).toContain("One two three");
  });

  it("splits a very long sentence at clause boundaries", () => {
    const long = `${"alpha ".repeat(30)}, ${"beta ".repeat(30)}.`;
    const chunks = chunkForSpeech(long, 80);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(80);
  });
});
