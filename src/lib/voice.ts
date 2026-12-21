/**
 * Browser speech helpers shared by NEXA's voice input and output.
 * Pure functions only, so they can be unit tested without a browser.
 */

export type SpeechResultLike = ArrayLike<{ transcript: string }> & { isFinal?: boolean };

export type SpeechBatch = {
  finals: string[];
  interim: string;
};

export function normalizeSpeechText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Speech engines report cumulative results: the same final entries are sent
 * again on every event. Track committed indices so each final is committed
 * exactly once, and treat non-final entries as replaceable preview text.
 */
export function collectSpeechResults(
  results: ArrayLike<SpeechResultLike>,
  finalizedIndices: Set<number>
): SpeechBatch {
  const finals: string[] = [];
  let interim = "";
  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const transcript = normalizeSpeechText(result?.[0]?.transcript ?? "");
    if (!transcript) continue;
    if (result.isFinal) {
      if (finalizedIndices.has(i)) continue;
      finalizedIndices.add(i);
      finals.push(transcript);
    } else {
      interim = interim ? `${interim} ${transcript}` : transcript;
    }
  }
  return { finals, interim };
}

/**
 * Append dictation to the current input without repeating a tail the browser
 * may have re-emitted (e.g. "hello" arriving twice for the same phrase).
 */
export function appendTranscript(previous: string, addition: string): string {
  const clean = normalizeSpeechText(addition);
  if (!clean) return previous;
  if (!previous) return clean;
  if (previous.toLowerCase().endsWith(clean.toLowerCase())) return previous;
  return `${previous} ${clean}`;
}

/* ------------------------------------------------------------------ */
/* Speech output: voice choice, pronunciation and natural pacing.      */
/* ------------------------------------------------------------------ */

export type VoiceDescriptor = {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
};

type VoicePreference = { pattern: RegExp; score: number };

// Preferences for the most natural free voices across macOS, Chrome, Edge
// and Safari. Higher scores win; unknown voices still get a baseline.
const NATURAL_VOICE_PREFERENCES: VoicePreference[] = [
  { pattern: /(natural|neural|enhanced|premium)/i, score: 34 },
  { pattern: /siri/i, score: 26 },
  { pattern: /google (us|uk) english/i, score: 24 },
  { pattern: /microsoft .*(aria|jenny|ava|emma|sonia|libby|michelle|clara)/i, score: 22 },
  {
    pattern: /(aria|jenny|ava|samantha|allison|susan|serena|zoe|olivia|sonia|libby|michelle|clara|karen|moira|tessa)/i,
    score: 20,
  },
  { pattern: /(female|woman)/i, score: 6 },
];

// Classic macOS novelty/robotic voices that sound mechanical.
const ROBOTIC_VOICES =
  /(zarvox|albert|fred|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|deranged|hysterical|princess|ralph|kathy|grandma|grandpa|junior|bruce|agnes|vicki|victoria|xyz)/i;

export function scoreVoice(voice: VoiceDescriptor): number {
  if (!/^en([-_]|$)/i.test(voice.lang)) return -100;
  let score = 0;
  if (voice.default) score += 5;
  if (voice.localService) score += 3;
  if (/en[-_]US/i.test(voice.lang)) score += 8;
  else if (/en[-_]GB/i.test(voice.lang)) score += 4;
  for (const preference of NATURAL_VOICE_PREFERENCES) {
    if (preference.pattern.test(voice.name)) score += preference.score;
  }
  if (ROBOTIC_VOICES.test(voice.name)) score -= 50;
  return score;
}

export function pickBestVoice<T extends VoiceDescriptor>(voices: T[]): T | null {
  let best: T | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const voice of voices) {
    const score = scoreVoice(voice);
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return bestScore > -100 ? best : null;
}

// Spoken forms for tokens a TTS engine would otherwise spell out oddly.
const PRONUNCIATIONS: [RegExp, string][] = [
  [/\bA2A\b/g, "A to A"],
  [/\bMCP\b/g, "M C P"],
  [/\bAPIs\b/g, "A P I's"],
  [/\bAPI\b/g, "A P I"],
  [/\bAI\b/g, "A I"],
  [/\bLLMs\b/g, "L L M's"],
  [/\bLLM\b/g, "L L M"],
  [/\bRAG\b/g, "R A G"],
  [/\bSQL\b/g, "S Q L"],
  [/\bUI\b/g, "U I"],
  [/\bUX\b/g, "U X"],
  [/\bCI\/CD\b/g, "C I C D"],
  [/\b3D\b/g, "three D"],
  [/\bNEXA\b/g, "Nexa"],
  [/\bNext\.js\b/g, "Next dot J S"],
  [/\bNode\.js\b/g, "Node dot J S"],
  [/\bFastAPI\b/g, "Fast A P I"],
  [/\bPostgreSQL\b/g, "Postgres Q L"],
  [/\bDevHub\b/g, "Dev Hub"],
  [/\bPhysioMotion\b/g, "Physio Motion"],
  [/\bSupabase\b/g, "Supa base"],
];

/**
 * Turn markdown or model output into clean, pronounceable prose: drop code
 * blocks, link targets and markup, expand abbreviations, keep punctuation
 * for intonation.
 */
export function sanitizeForSpeech(input: string): string {
  let text = input;
  text = text.replace(/```[\s\S]*?```/g, " (code) ");
  text = text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  text = text.replace(/https?:\/\/\S+/g, "link");
  text = text.replace(/`([^`]+)`/g, "$1");
  text = text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_~]{1,3}([^*_~]+)[*_~]{1,3}/g, "$1")
    .replace(/[|#*_~]+/g, " ")
    .replace(/&/g, " and ")
    .replace(/%/g, " percent")
    .replace(/[→·]/g, ", ")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "");

  for (const [pattern, replacement] of PRONUNCIATIONS) {
    text = text.replace(pattern, replacement);
  }
  return normalizeSpeechText(text).replace(/\s+([,.;:!?])/g, "$1");
}

function splitLongSentence(sentence: string, maxLength: number): string[] {
  const pieces: string[] = [];
  let rest = sentence;
  while (rest.length > maxLength) {
    const window = rest.slice(0, maxLength);
    let cut = Math.max(
      window.lastIndexOf(", "),
      window.lastIndexOf("; "),
      window.lastIndexOf(": "),
      window.lastIndexOf(" ")
    );
    if (cut < maxLength * 0.4) cut = maxLength;
    else cut += 1;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces;
}

/**
 * Split prose into utterance-sized chunks at sentence boundaries (falling
 * back to clauses) so each utterance keeps natural intonation and the queue
 * can be cancelled cleanly.
 */
export function chunkForSpeech(input: string, maxLength = 180): string[] {
  const text = normalizeSpeechText(input);
  if (!text) return [];
  const units = (text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [text])
    .flatMap((unit) => splitLongSentence(unit.trim(), maxLength))
    .filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const unit of units) {
    const candidate = current ? `${current} ${unit}` : unit;
    if (candidate.length <= maxLength) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = unit;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}
