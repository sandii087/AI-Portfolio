# AI-Portfolio — Sandeep Yadav

Personal portfolio and engineering showcase: an interactive 3D hero, a technology sphere, an AI assistant with an allowlisted 32-tool registry, a Recruiter Mode evidence mapper, a GitHub activity section and a deterministic Agent Evaluation Lab with 24 synthetic scenarios. See `PORTFOLIO_UPGRADE_REPORT.md` for the V3 upgrade report with honest verification status per feature.

**Live:** https://sandeep-ai-portfolio.vercel.app

## Overview

The portfolio presents verified software engineering and applied AI work without invented metrics. Every project claim is traceable to a case study, a test or the project's own source. Pages are static; four server-side API routes power the assistant (`/api/ask`), the allowlisted tool registry (`/api/tools`), Recruiter Mode (`/api/recruiter`) and public GitHub metadata (`/api/github`).

**Provider honesty:** the assistant reports which provider answered each message (`local search`, `gemini · <model>` or `rival · A2A v0.3`). The Rival A2A adapter is implemented server-side and its agent card is verified, but no live Rival runtime call is claimed until a runtime API key is configured (see the upgrade report).

## Features

- **Interactive 3D hero** — React Three Fiber particle network with pointer interaction, drag rotation and inertia; graceful WebGL fallback.
- **Glass portrait** — CSS-perspective tilt with a moving reflection that returns to rest.
- **"Tools I work with" technology sphere** — Fibonacci-distributed words with depth styling, auto-rotation, drag/touch inertia, pause/resume and keyboard control. The categorized list is generated from the same data source.
- **NEXA (Intelligent Portfolio Agent)** — the site's terminal-style AI assistant (`Cmd/Ctrl+K`, `Escape`, commands such as `help`, `whoami`), identified in the UI as `NEXA · Intelligent Portfolio Agent` with the terminal prompt `nexa@portfolio`. Provider chain: Rival A2A (when configured) → Gemini (when configured) → deterministic local search, with the answering provider labelled on every reply and an expandable real activity panel. Supports stop (aborts the in-flight request), retry, copy, expand/minimize, safe markdown, optional push-to-talk voice input and read-aloud, and allowlisted page actions (navigate, highlight projects/technologies, rotate/pause the sphere and 3D scene, reset the view, open case studies) that manual interaction always overrides.
- **Agent Evaluation Lab** (`/lab`) — 24 synthetic scenarios (the original six preserved) evaluated by a deterministic tri-state rule engine (`PASS` / `NEEDS REVIEW` / `FAIL`), with trace explorer, filters, side-by-side comparison, bounded custom-trace evaluation and deterministic report export (Markdown/JSON download).
- **Recruiter Mode** (`/recruiter`) — paste a job description or pick one of eight role presets; requirements are mapped to documented evidence and explicit gaps. Transparent evidence mapping only — no ATS score, percentage match, ranking or invented years of experience; input is processed in memory and never stored.
- **Command palette** (`Cmd/Ctrl+Shift+K`) — jump to sections, case studies, `/lab`, `/recruiter`, or open the assistant.
- **Interactive architecture diagrams** — clickable layer diagrams on every project card and case-study page (conceptual, from verified project descriptions), plus a synthetic Sandy command-trace simulator that never executes OS commands.
- **Public GitHub activity** — server-fetched, cached public metadata for `github.com/sandii087` with honest live/cache/stale/unavailable states.
- **Three featured case studies** — Sandy Mac AI Assistant, PhysioMotion AI, DevHub AI, separating implemented work from draft or planned capabilities.
- **Credentials** — six verified credentials with verification links.
- **Responsive design** — tested from 320px mobile layouts to desktop, with reduced-motion support.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 3 with a custom glass system |
| 3D | Three.js, React Three Fiber, drei |
| Motion | Framer Motion (reduced-motion aware) |
| Assistant | Server-side provider chain (Rival A2A → Gemini → deterministic local search), prompt-injection screening, rate limiting, bounded inputs |
| Tests | Vitest (unit), Playwright (desktop + mobile e2e, axe accessibility) |

No paid services are required. The site works without any API key.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    P[Next.js pages] --> C[Components]
    C --> H[Hero 3D scene]
    C --> S[Technology sphere]
    C --> A[Assistant widget]
    C --> L[Evaluation Lab]
    C --> CP[Command palette]
    C --> RM[Recruiter Mode]
    C --> GH[GitHub activity]
  end
  A -->|POST /api/ask| R[Assistant service]
  R -->|Rival A2A when configured| VA[Rival agent]
  R -->|GEMINI_API_KEY set| G[Gemini API]
  R -->|always recorded| T[32-tool registry]
  R -->|fallback| K[Local portfolio knowledge]
  A -->|allowlisted actions only| B[Portfolio controller bus]
  B --> H
  B --> S
  RM -->|POST /api/recruiter| E[Evidence matcher]
  GH -->|GET /api/github| GI[GitHub public API + cache]
  L --> V[Deterministic verdict engine]
  K --> D[(portfolio-data.json)]
  E --> D
  T --> D
```

## Folder structure

```
src/
  app/            # App Router pages, API routes, global styles
    api/ask/      # Assistant endpoint (provider chain + local fallback)
    api/tools/    # Allowlisted 32-tool registry endpoint
    api/recruiter/# Recruiter Mode evidence mapping
    api/github/   # Cached public GitHub metadata (fixed account)
    lab/          # Evaluation Lab page (24 synthetic scenarios)
    recruiter/    # Recruiter Mode page
    projects/     # Case-study pages
  components/     # Hero, sphere, assistant, lab, recruiter, palette, diagrams
  content/        # portfolio-data.json, tech stack, evaluation scenarios
  lib/            # assistant service, tool registry, providers, security,
                  # recruiter matcher, GitHub client, verdict engine, actions
tests/
  unit/           # Vitest: tools, providers, routes, security, verdicts, assistant
  e2e/            # Playwright: desktop + mobile, accessibility, V3 flows
```

## Environment variables

All optional; the site works without them.

| Name | Purpose | Required for |
|---|---|---|
| `GEMINI_API_KEY` | Enables live Gemini answers in the assistant | Optional Gemini fallback |
| `GEMINI_MODEL` | Overrides the preferred Gemini model | Optional |
| `RIVAL_PORTFOLIO_AGENT_URL` | Rival A2A agent endpoint (allowlisted host only) | Optional Rival runtime |
| `RIVAL_PORTFOLIO_API_KEY` | Portfolio-agent *runtime* key (never the management MCP key) | Optional Rival runtime |
| `PORTFOLIO_TOOL_API_KEY` | Optional server-to-server key for `POST /api/tools` | Optional |
| `GITHUB_TOKEN` | Optional token for GitHub API rate-limit headroom | Optional |

See `.env.example` for placeholders. The Rival agent card is verified, but live Rival `message/send` calls are **not** live-verified until a runtime key is configured server-side; until then the assistant labels answers honestly as local search (or Gemini when configured).

Never commit real values; `.env*` files are gitignored.

## Local development

```bash
npm install
npm run dev            # http://localhost:3000
```

## Testing

```bash
npm run typecheck
npm run lint
npm test               # Vitest unit tests
npm run build
npx playwright install chromium   # first time only
npm run test:e2e       # desktop + mobile browser tests
npm run check-links    # external link checker
```

## Deployment

Vercel project `ai-portfolio` (team `keeponn87-7349`), production alias `sandeep-ai-portfolio.vercel.app`.

```bash
npx vercel deploy --prod --yes
```

`GEMINI_API_KEY` is configured as a Production environment variable in Vercel (server-side only). Without provider keys, the assistant falls back to local portfolio search. Set `RIVAL_PORTFOLIO_AGENT_URL` + `RIVAL_PORTFOLIO_API_KEY` (runtime key only) in Vercel server env to enable live Rival A2A answers.

## Known limitations

- The assistant uses a free-tier Gemini quota when configured; under heavy demand (or when no provider key is set) it falls back to deterministic local search and labels the reply accordingly. Assistant responses are not token-streamed; Stop aborts the in-flight request.
- Rival A2A live messaging needs a dedicated runtime API key (the account-management key must never be shipped to the site); see `PORTFOLIO_UPGRADE_REPORT.md` §11/§24.
- 3D scenes depend on WebGL; a static fallback is shown when unavailable.
- The Evaluation Lab uses synthetic scenarios, not live model calls. Custom traces are evaluated locally and never leave the browser tab.
- 10 npm audit findings remain (7 moderate, 1 high, 2 critical in dev/tooling dependencies); fixes require breaking major upgrades and were not applied blindly — see the upgrade report §18.
- PhysioMotion AI's source repository is public: [PhysioMotion-AI](https://github.com/sandii087/PhysioMotion-AI); the live app and case study are linked.
- Sandy Mac AI Assistant has no public repository; source is available on request.

## Link policy

- **PhysioMotion AI** — [public source](https://github.com/sandii087/PhysioMotion-AI), [live app](https://physiomotion-ai-nine.vercel.app).
- **DevHub AI** — public [repository](https://github.com/sandii087/devhub-ai) and [live app](https://devhub-ai-z6gw.onrender.com).
- **Sandy Mac AI Assistant** — source on request; case study public.
- **Official résumé** — https://sandeep-ai-portfolio.vercel.app/resume/Sandeep_Yadav_Software_Engineer.pdf

## Credibility notes

No clinical validation, autonomous or unsupervised behaviour, invented metrics or confidential Mercor material is claimed. Credential links point to issuer verification pages where available.
