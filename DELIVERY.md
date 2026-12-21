# Delivery report — AI-Portfolio

## V3.0 addendum (2026-12-21)

**Status:** Implemented and verified locally on branch `feat/agentic-portfolio-v3`; Vercel preview verification pending owner approval for production promotion. Full details: `PORTFOLIO_UPGRADE_REPORT.md`.

- Preserved all V2 interactive features (3D hero, technology sphere, tilt portrait, assistant, evaluation lab, case studies, résumé/credential links); regression tests cover them.
- Added: 32-tool allowlisted registry (`/api/tools`), Recruiter Mode (`/recruiter`), 24-scenario Evaluation Lab with compare/custom/report export, command palette (`Ctrl/Cmd+Shift+K`), architecture diagrams + Sandy trace simulator, public GitHub activity section, optional voice in the assistant, SEO/security headers.
- Rival: dedicated agent “Sandeep AI — Engineering Portfolio Assistant” (active, 5 specialist sub-agents, 6 knowledge entries); A2A agent card verified. Live Rival messaging is **not** claimed: no runtime API key is configured (management key must never ship). Draft workflow created but never run. No billable Rival operation was executed.
- Verification (2026-12-21): typecheck ✓, lint ✓ (0 warnings), unit 184/184, Playwright e2e 76/76 (desktop+mobile incl. new V3 flows), axe 0 serious/critical on `/`, `/lab`, `/recruiter`, `/projects/devhub-ai`, `/projects/sandy-mac-ai-assistant`, production build ✓, links 15/15 (2 known bot-blocked: LinkedIn 999, one credential 403). npm audit: 10 findings remain (see report).
- No paid services purchased; no production deploy performed in this upgrade step.

---

# Delivery report — AI-Portfolio

**Status:** Built, tested, deployed and published with owner approval.

- Live portfolio: https://sandeep-ai-portfolio.vercel.app
- Source repository: https://github.com/sandii087/AI-Portfolio
- GitHub profile README: https://github.com/sandii087/sandii087
- GitHub profile website field: **pending** — the stored `gh` token lacks the `user` scope; owner completion of `gh auth refresh -h github.com -s user` is required, or set it manually at https://github.com/settings/profile.

No paid services or external AI keys were activated.

## Delivered

1. **Working local portfolio** — `/Users/sandeepyadav/Desktop/AI-Portfolio`. Run `npm install && npm run dev`.
2. **Desktop & mobile screenshots** — `docs/screenshots/home-desktop.png`, `home-mobile.png`, `lab-desktop.png`, `lab-mobile.png` (captured from the production build at 1440×900 and 390×844).
3. **Functional 3D Evaluation Lab** — `/lab` and the homepage section. Six synthetic scenarios; verdicts computed by `src/lib/evaluation.ts`, with a deterministic WebGL scene and a CSS fallback when WebGL is unavailable.
4. **Three verified case studies** — `/projects/physiomotion-ai`, `/projects/devhub-ai`, `/projects/sandy-mac-ai-assistant`, with real screenshots, caveats, and status labels.
5. **Mercor experience + certificate** — Pyramid, Goldfish, Odin, and Dawn onboarding only; exact certificate title, verified URL, image, and ID.
6. **Official résumé** — `public/resume/Sandeep_Yadav_Software_Engineer.pdf` (single official file, verified by SHA-256).
7. **Tested links** — 6/6 external links reachable or explicitly bot-blocked (see below).
8. **Deployment instructions** — `README.md`.
9. **This honest report** and the private evidence checklist at `../AI-Resume/EVIDENCE_CHECKLIST.md`.

## Verification summary

| Check | Result |
|---|---|
| TypeScript | pass |
| ESLint | pass (0 warnings) |
| Vitest unit | 17/17 |
| Playwright e2e (desktop + mobile) | 20/20 |
| axe-core WCAG 2.1 A/AA | 0 serious/critical violations |
| Production build | success (9 pages) |
| Link validation | 6/6 |
| PDF text extraction | 1 page, no forbidden content |
| DOCX content | verified, hyperlinks intact |
| Mobile overflow | 0 px at 390×844 |

## Honest limitations / remaining issues

- **GitHub profile website field not set yet** (token scope blocked). The profile README is live and links to the portfolio; only the profile "Website" metadata field remains. See the top of this file for the one-time auth step.
- **No public repository for Sandy Mac AI Assistant.** Email-based source request is provided. No link was invented.
- **PhysioMotion repository is private**; the live Vercel app is reachable and labelled. Some content is draft and explicitly not clinically validated; payment features are disabled test-mode scaffolding.
- **DevHub live demo was unreachable** during verification. The public repository is linked; the demo is not presented as a working button.
- **LinkedIn could not be independently verified** by automated fetch (HTTP 999 bot block); the URL is preserved from the original résumé.
- **Mercor verification URL returned 403 to the scripted link checker**, but a direct page fetch returned the full "Verified credential / Sandeep Yadav is Mercor-certified" content. The certificate image is included locally.
- **OpenAI Academy credential pages are JS-rendered**; only the original résumé listing could be checked, not the displayed certificate body.
- **"Ask Sandeep" is static FAQ mode**, not a model-backed assistant. This is intentional: no API key, no data exposure, deterministic answers, per-IP rate limit (in-memory, so per-instance rather than globally distributed).
- **Playwright uses the local Google Chrome path** by default via `CHROME_PATH` / macOS default. Set `CHROME_PATH` for another machine.
- **First-load JS on the homepage is ~420 kB** because Three.js/R3F is bundled. Acceptable locally; could be trimmed later by route-splitting the 3D scene.

## Approval status

- ✅ Create `AI-Portfolio` repository under `sandii087` — done.
- ✅ Deploy publicly to Vercel — done.
- ✅ Update GitHub profile README — done.
- ✅ Insert the new portfolio URL into PDF/DOCX — done.
- ⏳ GitHub profile website field — blocked by token scope; owner action needed.
- No paid service or external AI key was activated.
