import { describe, expect, it } from "vitest";
import {
  appendTranscript,
  collectSpeechResults,
  normalizeSpeechText,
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
