# Test report — AI-Portfolio V3.0

**Date:** 2026-12-21 · **Branch:** `feat/agentic-portfolio-v3` · **Environment:** macOS, Node v26.15.0, local Google Chrome (Playwright `executablePath` default), dev server `http://127.0.0.1:3000` for e2e, production build (`next start`, port 3100) for screenshot/header checks.

## Results

| Suite | Command | Result |
|---|---|---|
| TypeScript | `npm run typecheck` | PASS — 0 errors |
| Lint | `npm run lint` | PASS — 0 warnings/errors |
| Unit/integration | `npm test` | PASS — 12 files, **184/184** |
| E2E (desktop + mobile) | `npm run test:e2e` | PASS — **76/76** |
| Accessibility (axe, in e2e) | WCAG 2a/2aa/2.1a/2.1aa | PASS — 0 serious/critical on `/`, `/lab`, `/recruiter`, `/projects/devhub-ai`, `/projects/sandy-mac-ai-assistant` (× desktop/mobile) |
| Production build | `npm run build` | PASS — 11 routes |
| Links | `npm run check-links` | PASS — 15/15 (LinkedIn 999 + one credential 403 = known bot-blocks) |
| Dependency audit | `npm audit` | **10 findings** (7 moderate, 1 high, 2 critical) — unfixed, require breaking majors; see below |

## Unit coverage highlights

- Tool registry: all 32 tools execute with valid input; unknown tools 404; invalid/extra-field input 400; timeouts/aborts handled.
- Providers: Rival config gating (host/path/key), mocked `message/send` success/error/timeout parsing; Gemini model-chain fallback with mocked fetch; secrets never appear in outputs.
- API routes: bounded bodies (413), content-type/JSON validation (400/415), rate-limit headers behaviour, `/api/github` cache + rate-limit degradation with mocked fetch, recruiter no-ATS assertions.
- Assistant service: injection screening (provider never called), deterministic recruiter routing, provider-chain activity events, local `search_portfolio` execution recorded.
- Evaluation: 24 scenarios’ computed verdicts match expected; filters/compare/custom-trace validation/report generation deterministic.
- Security: rate limiter windows, bounded JSON reader, safe-equal, text cleaning.

## E2E coverage highlights (76 tests)

Retained V2 tests (single H1, hero canvas frame-change, portrait tilt, sphere drag/pause/details, project order/links, exactly-2 résumé links, exactly-6 credentials, deterministic lab, assistant context, reduced motion, mobile overflow/menu, no console errors, navigation from subpages) plus new V3 tests:

- Recruiter Mode: validation error, preset mapping, evidence/gap rendering, no `\d+%`, copy summary, `.md` download filename.
- Evaluation Lab: 24-scenario group count, verdict filter, compare tab (including identical-checks case), custom trace verdict transitions and flat-JSON-arg rejection, report preview (`Scenarios: 24`, `"total": 24`, `"repeatable": true`) and JSON download filename.
- Command palette: open via `Ctrl+Shift+K`, navigate to `/recruiter`, open assistant.
- Assistant: provider badge honesty (`local search`), activity panel (32 registered), copy, maximize/minimize, Stop→“stopped”→Retry flow with a held request.
- AI control: 3D scene pause/amber/slower/reset via `data-scene-*`; sphere pause-freeze/rotate/focus/reset via `data-ai-rotation`/`data-focused`; project-card highlight; case-study opening — each followed by manual-override assertions.
- Architecture diagrams on cards + all case studies; Sandy simulator allowlist approved/refused traces with “no device commands executed”.
- GitHub section: live repos or honest unavailable/rate-limited fallback.
- Test-harness note: multi-step assistant flows now close the panel via a verified `closeAssistant` helper (Escape toggles the launcher; blind Escape presses previously desynced state), and the Playwright global timeout was raised to 60s for cold dev-route compilation. No product code was weakened to pass tests.

## Browser/screenshot verification (production build)

Viewports 1440×900, 1920×1080, 1024×768, 390×844, 360×800: hero canvas PNG frames differ between captures at every viewport (real animation), horizontal overflow 0px at every viewport, zero page errors. Route screenshots: `/recruiter`, `/lab`, all three case studies. Manual axe run with the assistant panel open (answered question rendered): 0 violations. Artefacts: `docs/baseline/*.png` (before), `docs/after/*.png` (after) — local workstation files, gitignored by repo convention.

## Dependency audit (unfixed)

`npm audit` → 10 vulnerabilities: `postcss` ≤8.5.22 via `next` (high), `tinypool`/`@vitest/mocker` via `vitest` (critical), `eslint`→`file-entry-cache`→`rimraf`→`glob` chain (moderate). `npm audit fix --force` would install breaking majors (Next 16.5.3, Vitest 5.1.2, ESLint 10.17.0); not applied in this upgrade. No dependencies were added.

## Not verified

- Live Rival `message/send` and Gemini calls (no runtime keys in this environment; provider tests use mocked fetch). Rival agent card verified by direct GET.
- Real-microphone voice input (headless Chrome); voice code is feature-detected with typed fallback.
- Lighthouse/Core Web Vitals (not measured; build sizes in `PORTFOLIO_UPGRADE_REPORT.md` §17).
- Hosted Vercel preview/production behaviour (pending preview deploy + owner approval for promotion).
