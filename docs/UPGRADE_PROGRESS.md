# Upgrade progress

Continuation of the interrupted AI-Portfolio upgrade.
Branch: `feat/agentic-portfolio-v3` · started 2026-12-22.

This file is the durable checkpoint: each phase is committed separately so a
model timeout never loses completed work.

## Phase 1 - 3D technology sphere: DONE
- `e5a864f` feat(stack): liquid-glass technology sphere with collision-safe labels
- macOS-inspired glass chips and sphere lighting in `src/app/globals.css`
  (`.tech-chip`, `.tech-sphere`).
- Screen-space collision resolution in `src/components/StackSection.tsx`:
  no overlapping labels; every visible label is clamped inside the circular
  sphere at every rotation angle using its measured box.
- Depth-based scale/opacity/z-index, category accent colours, inertia drag
  with pitch limits, pointer capture, keyboard rotation, reset control.
- Preserved NEXA action bus (`focus_technology`, `rotate_technology_sphere`,
  `reset_3d_view`, `control_3d_scene`), `data-focused` / `data-ai-rotation`
  hooks and the pause/resume control names used by tests.
- Verified: `npm run typecheck`, sphere Playwright tests (desktop), unit suite.

## Phase 2 - NEXA voice recognition: DONE
- `1462941` fix(voice): single-session NEXA dictation with duplicate-proof transcripts
- Exactly one recognition session at a time; session ids ignore late events.
- Cumulative engine results: each final committed once; interim shown as a
  replaceable preview (no repeated words / duplicate transcripts).
- Accurate mic state (onstart/onend + synchronous ref), mic released when the
  panel closes, NEXA stops listening before speaking or submitting.
- Pure helpers in `src/lib/voice.ts`, covered by unit tests.

## Phase 3 - Natural voice: DONE
- `ca33738` feat(voice): natural NEXA speech with voice picker and preview
- Auto-selects the most natural free English voice, avoids novelty voices,
  persists the choice; voice selection + preview + stop controls.
- Markdown/code/link cleanup, abbreviation pronunciation, sentence/clause
  chunking for pacing and intonation, neutral pitch.
- Single utterance queue with token guard: no overlapping playback.

## Phase 4 - Verification and deployment: DONE
- Unit suite: 204 passed (13 files).
- `npm run typecheck`: pass. `npm run lint`: pass (0 warnings/errors).
- Production build (`npm run build`): pass.
- Full Playwright regression (desktop + mobile, 2 workers): 75/76 passed.
  The single failure (desktop Recruiter Mode evidence brief) passed on a
  serial re-run - parallel-load flakiness, not a regression.
- Vercel preview (Preview environment, production untouched):
  **https://ai-portfolio-kezf7djg9-keeponn87-7349.vercel.app**
  Verified `/`, `/recruiter`, `/lab`, `/projects/devhub-ai` all return 200.
- Production alias (https://sandeep-ai-portfolio.vercel.app) still serves the
  previous production deployment; no promotion was performed.

