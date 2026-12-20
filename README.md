# AI-Portfolio — Sandeep Yadav

Personal portfolio and engineering showcase: an interactive 3D hero, a technology sphere, an AI assistant and a deterministic Agent Evaluation Lab.

**Live:** https://sandeep-ai-portfolio.vercel.app

## Overview

The portfolio presents verified software engineering and applied AI work without invented metrics. Every project claim is traceable to a case study, a test or the project's own source. The site is fully static except for one server-side API route that powers the assistant.

## Features

- **Interactive 3D hero** — React Three Fiber particle network with pointer interaction, drag rotation and inertia; graceful WebGL fallback.
- **Glass portrait** — CSS-perspective tilt with a moving reflection that returns to rest.
- **"Tools I work with" technology sphere** — Fibonacci-distributed words with depth styling, auto-rotation, drag/touch inertia, pause/resume and keyboard control. The categorized list is generated from the same data source.
- **Sandeep's AI Assistant** — terminal-style chat (`Cmd/Ctrl+K`, `Escape`, commands such as `help`, `whoami`, `cd devhub`). Answers via Gemini when `GEMINI_API_KEY` is configured, otherwise via local portfolio search. Every reply is labelled `gemini · <model>` or `local search`.
- **Agent Evaluation Lab** (`/lab`) — six synthetic scenarios evaluated by a deterministic tri-state rule engine (`PASS` / `NEEDS REVIEW` / `FAIL`), showing expected vs actual behaviour, evidence, rule trace and a recommended correction.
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
| Assistant | Server-side route calling Gemini REST API with a local-search fallback, rate limiting and input validation |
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
  end
  A -->|POST /api/ask| R[API route]
  R -->|GEMINI_API_KEY set| G[Gemini API]
  R -->|fallback| K[Local portfolio knowledge]
  L --> V[Deterministic verdict engine]
  K --> D[(portfolio-data.json)]
```

## Folder structure

```
src/
  app/            # App Router pages, API route, global styles
    api/ask/      # Assistant endpoint (Gemini + local fallback)
    lab/          # Dedicated Evaluation Lab page
    projects/     # Case-study pages
  components/     # Hero, sphere, assistant, lab, sections, portrait
  content/        # portfolio-data.json, tech stack, evaluation scenarios
  lib/            # assistant matching, knowledge base, verdict engine
tests/
  unit/           # Vitest: verdict engine, assistant, commands
  e2e/            # Playwright: desktop + mobile, accessibility
```

## Environment variables

All optional; the site works without them.

| Name | Purpose | Example |
|---|---|---|
| `GEMINI_API_KEY` | Enables live Gemini answers in the assistant | `your-google-ai-studio-key` |
| `GEMINI_MODEL` | Overrides the preferred model | `gemini-2.5-flash-lite` |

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

`GEMINI_API_KEY` is configured as a Production environment variable in Vercel (server-side only). Without it, the assistant falls back to local portfolio search.

## Known limitations

- The assistant uses a free-tier Gemini quota; under heavy demand it falls back to local search.
- 3D scenes depend on WebGL; a static fallback is shown when unavailable.
- The Evaluation Lab uses synthetic scenarios, not live model calls.
- PhysioMotion AI's source repository is public: [PhysioMotion-AI](https://github.com/sandii087/PhysioMotion-AI); the live app and case study are linked.
- Sandy Mac AI Assistant has no public repository; source is available on request.

## Link policy

- **PhysioMotion AI** — [public source](https://github.com/sandii087/PhysioMotion-AI), [live app](https://physiomotion-ai-nine.vercel.app).
- **DevHub AI** — public [repository](https://github.com/sandii087/devhub-ai) and [live app](https://devhub-ai-z6gw.onrender.com).
- **Sandy Mac AI Assistant** — source on request; case study public.
- **Official résumé** — https://sandeep-ai-portfolio.vercel.app/resume/Sandeep_Yadav_Software_Engineer.pdf

## Credibility notes

No clinical validation, autonomous or unsupervised behaviour, invented metrics or confidential Mercor material is claimed. Credential links point to issuer verification pages where available.
