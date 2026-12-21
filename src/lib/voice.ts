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
