# Project status — AI-Portfolio (Sandeep Yadav)

**Date:** 2026-12-21 · **Branch:** `feat/agentic-portfolio-v3` · **Baseline:** `main` @ `c1c94db`
**Live production (unchanged):** https://sandeep-ai-portfolio.vercel.app
**Full report:** `PORTFOLIO_UPGRADE_REPORT.md`

## Current state

V3.0 implemented and verified locally on the feature branch. All V2 interactive features preserved (3D hero, technology sphere, tilt portrait, assistant, Evaluation Lab, case studies, résumé/credential links). New: 32-tool allowlisted registry (`/api/tools`), Recruiter Mode (`/recruiter`), 24-scenario Evaluation Lab with compare/custom/report export, command palette (`Ctrl/Cmd+Shift+K`), architecture diagrams + Sandy synthetic simulator, public GitHub activity section, assistant activity panel/stop/retry/copy/voice, AI control of 3D scene/sphere/cards with manual override, SEO + security headers.

Verification (2026-12-21): typecheck ✓ · lint ✓ 0 warnings · unit 184/184 (12 files) · Playwright e2e 76/76 (desktop + mobile) · production build ✓ · links 15/15 (2 known bot-blocked) · axe 0 serious/critical on 5 routes × 2 viewports · production screenshots at 5 viewports: canvas frames change, overflow 0.

## Commits on this branch

- `8146049` feat(server): 32-tool registry, provider chain, bounded API routes
- `ba9f056` feat(ui): Recruiter Mode, Evaluation Lab 24, palette, diagrams, GitHub, SEO/headers
- `33904ee` feat(assistant): stop/retry/copy/activity/voice + AI 3D/sphere control
- `5058a65` test(e2e): V3 flows + AI-control + extended axe
- docs commit: this report set + README/DELIVERY updates (see `git log`)

## Rival (CortexOne)

- Agent *Sandeep AI — Engineering Portfolio Assistant* (`fef3e609-…`, slug `sandeep-ai-engineering-portfolio-assistant`) active with 5 specialist sub-agents and 6 knowledge entries — read back via MCP 2026-12-21.
- A2A agent card verified (JSONRPC endpoint, streaming true). Live `message/send` **BLOCKED**: no portfolio-agent runtime API key; management key must never ship. No billable Rival call made (balance ~0.99999 of included balance, agent runs: none).
- Draft workflow *Portfolio Recruiter Evidence Brief (draft)* (`2ceb6fc7-…`) inactive, never run.

## Blockers / owner decisions needed

1. Issue a Rival **runtime** API key for the portfolio agent and set `RIVAL_PORTFOLIO_AGENT_URL` + `RIVAL_PORTFOLIO_API_KEY` as Vercel server env.
2. Approve estimated cost before any live Rival test/workflow run.
3. Verify the Vercel preview (URL recorded below once deployed) and explicitly approve production promotion — **not yet done**.
4. Optional: confirm `GEMINI_API_KEY` in Vercel Production env (not set locally; live Gemini not verified here).
5. npm audit: 10 findings (7 moderate, 1 high, 2 critical) need breaking majors (Next 16/Vitest 5/ESLint 10) — separate scoped change.

## Deployment

- Vercel project: existing `ai-portfolio` (team `keeponn87-7349`). No duplicate project created.
- Preview URL: **https://ai-portfolio-44s0j411v-keeponn87-7349.vercel.app** (latest; deployed 2026-12-21 from `feat/agentic-portfolio-v3`, includes the Recruiter Mode clear/reset controls).
- Preview verified against production baseline in a browser at 1440×900, 1024×768, 390×844 and 360×800: hero canvas frames change (real animation), technology sphere auto-rotates and responds to drag, technology details open, 0px horizontal overflow, no console/page errors. On the live preview `/recruiter`: mapping works, “Clear results” removes the brief, “Reset analysis” clears the preset and textarea, and no result survives a reload.
- Production promotion: **awaiting owner approval** (no production deployment performed).

## Known limitations

Assistant is not token-streamed (Stop aborts the request). Voice uses feature-detected browser speech APIs (not live-verified with a real mic). Rate limits are in-memory per instance. Lighthouse not measured. See `PORTFOLIO_UPGRADE_REPORT.md` §23.
