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

## Phase 4 - Verification and deployment: DONE (previous round)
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

## Round 2 - professional technology globe redesign

### Diagnosis of the previous sphere
- Labels were full text chips pushed around by per-frame collision
  resolution, so labels jumped between positions and the visible set churned.
- Euler rotation with a sine wobble on pitch; no quaternion, no hover pause,
  no selection hold, no category layout.
- Flat disc with a CSS-only sphere; no real glass, no icons, 10px text.
- All 44 labels competed for space at once, which caused crowding and
  flickering at the silhouette.

### New implementation
- `src/components/TechSphere.tsx`: rigid Fibonacci coordinates rotated by a
  single quaternion. Drag applies camera-space quaternion deltas with damped
  inertia; auto-rotation is one revolution per 150s. Hover, keyboard focus,
  selection and category focus pause rotation. Reduced motion disables
  auto-rotation.
- Deterministic visibility: depth cap, tile budget (8 desktop / 4 phone /
  12 immersive), greedy non-overlapping rectangle selection with hysteresis
  (`src/lib/sphere-layout.ts`, unit tested). Labels never move to resolve
  collisions - they only fade, and a global gate sequences fade-out before
  fade-in so two labels are never painted on top of each other.
- Boundary protection validates the complete rendered rectangle (width,
  height, padding, icon, safety factor) against the circular limit and
  clamps fading tiles so no partially visible tile can cross the edge.
- `src/components/TechGlobe.tsx`: React Three Fiber glass globe with a
  physical transmission material, fresnel rim shader, internal wireframe
  depth layer and lightformer environment; quality tiers for mobile, DPR
  caps, viewport-gated frameloop, disposal on unmount.
- Technology tiles use Simple Icons (CC0) and Lucide (ISC) via
  `react-icons`, short names (`MCP`, `A2A`, `R3F`) with full accessible names,
  and the details panel keeps complete names and verified usage.
- Interactive explorer: right-side categories filter and gather the globe
  into a stable sunflower constellation, per-tech focus, previous/next,
  pause/play, reset, immersive view, accessible list view, keyboard and
  touch support.
- Preserved NEXA action bus (`focus_technology`, `rotate_technology_sphere`,
  `reset_3d_view`, `control_3d_scene`), `data-focused`/`data-ai-rotation`
  hooks, pause/resume control names and all existing assistant tests.

### Verification
- `npm run typecheck`: pass · `npm run lint`: pass (0 warnings).
- Unit tests: **216 passed** (14 files), including 12 sphere-layout tests
  (boundary rectangle, overlap, deterministic selection, slot assignment,
  adaptive budget) and the voice tests.
- Full Playwright regression (desktop + mobile, 2 workers): **87/90 passed**.
  The 3 failures were 60 s timeouts under machine load (two assistant action
  tests and the motion recording teardown); the two assistant tests passed
  serially and the motion recording passed standalone. No functional
  assertion failed.
- Accessibility: axe scan of `/`, `/lab`, `/recruiter` and two case studies -
  0 serious/critical violations on desktop and mobile.
- Production build: pass.
- Measured frame rate (headless Chrome, dev server): 54 FPS desktop /
  60 FPS mobile; real hardware is expected to reach 60.
- Visual: screenshots at 320/390/768/1024/1440/1920 sampled across a full
  rotation, plus before/after captures in `docs/baseline` and `docs/after`;
  motion recording at `docs/after/tech-sphere-motion.webm`.
- Vercel preview (Preview environment; production untouched):
  **https://ai-portfolio-gk9c0rmwv-keeponn87-7349.vercel.app** - `/`,
  `/recruiter`, `/lab` and `/projects/devhub-ai` return 200 and the deployed
  HTML contains the new globe.

### Known limitations
- Density is deliberately capped (8 desktop / 4 phone / 12 immersive), so
  some technologies appear only as markers at any one angle; all 44 remain
  reachable by rotation, category, list view and the right-side list.
- The decorative WebGL glass falls back to a CSS sphere when WebGL is
  unavailable; typography is always DOM-rendered and never distorted.
- Auto-rotation starts enabled (pausable, 150 s per revolution) to preserve
  existing behaviour and tests; hover, focus and selection pause it.

