# AI-Portfolio — Sandeep Yadav

Premium, evidence-first portfolio for **AI Evaluator / AI Quality Assurance / Agentic AI / Full-Stack AI Engineering** roles.

> **Status: local build.** Not deployed. No GitHub repository was created and the GitHub profile was not modified. All public claims are traceable to the private evidence checklist at `../AI-Resume/EVIDENCE_CHECKLIST.md`.

## What is included

- **Homepage** — hero with an interactive 3D agent-pipeline visualisation, verified professional summary, four working calls to action.
- **Agent Evaluation Lab** — six synthetic, deterministic scenarios (successful execution, unsupported claim, tool failure, wrong conclusion, missing evidence, unsafe tool invocation). Verdicts come from a pure rule engine, never a model call.
- **Three featured case studies** — PhysioMotion AI, DevHub AI, Sandy Mac AI Assistant. Each separates implemented work from draft, disabled, or planned capabilities and uses real application screenshots where available.
- **Mercor experience** — Project Pyramid, Goldfish, Odin, and onboarding for Project Dawn, described strictly as evaluation assignments.
- **Certifications** — Mercor **Introduction to Agents** featured with its independently verified URL; other course completions listed as recorded on the original résumé.
- **Education & skills** — B.Tech only; skills grouped by where evidence exists.
- **Ask Sandeep** — server-side static FAQ fallback. No API key, no external model, rate limited, explicit uncertainty handling.
- **Contact** — working email, GitHub, LinkedIn, existing portfolio, and local résumé downloads.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 App Router, React 19, TypeScript |
| Styling | Tailwind CSS 3, custom glass/gradient system |
| 3D | Three.js, React Three Fiber, drei |
| Motion | Framer Motion (reduced-motion aware) |
| Tests | Vitest (unit), Playwright (desktop + mobile e2e) |
| Assistant | Server-side static FAQ route with in-memory rate limit |

No paid services, analytics, or external model keys are required.

## Setup

```bash
cd AI-Portfolio
npm install
npm run dev            # http://localhost:3000
```

Verify locally:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium   # first time only
npm run test:e2e
npm run check-links
```

## Live deployment

**Portfolio:** https://sandeep-ai-portfolio.vercel.app
**Source:** https://github.com/sandii087/AI-Portfolio

## Link policy

- **PhysioMotion AI:** source repository is private. The live Vercel application is linked; the GitHub button is explicitly labelled `private`.
- **DevHub AI:** public repository linked. The previously documented Render demo was unreachable at verification time, so it is not presented as a working button.
- **Sandy Mac AI Assistant:** no public repository. An email request-to-access action is provided. No fabricated link.
- **Portfolio URL:** set once in `src/content/site.ts` (`portfolioUrl`) and mirrored in `../AI-Resume/build_resume.py`. Change both, regenerate the résumé, then redeploy.
- **LinkedIn:** the URL is preserved from the original résumé. LinkedIn itself bot-blocks automated checks, so independent verification was unavailable.

## Deployment / update instructions

Deployment target: Vercel project `ai-portfolio` (team `keeponn87-7349`), alias `sandeep-ai-portfolio.vercel.app`. No environment variables are required.

```bash
vercel --prod --yes --scope keeponn87-7349
npm run check-links
npm run test:e2e
```

`vercel domains add sandeep-ai-portfolio.vercel.app ai-portfolio --scope keeponn87-7349` keeps the alias attached to production deployments. Deployment protection is disabled so the portfolio is publicly readable.

## Credibility notes

No clinical validation, RAG, autonomous agents, invented metrics, formal leadership titles, or confidential Mercor material are claimed. The evaluation lab uses clearly labelled synthetic data. The `Ask Sandeep` assistant cannot access private data.
