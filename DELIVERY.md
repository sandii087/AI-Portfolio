# Delivery report — AI-Portfolio (local)

**Status:** Complete locally. **Nothing public was changed.** No repository created, no deployment, no GitHub profile edit, no paid service or external AI key.

## Delivered

1. **Working local portfolio** — `/Users/sandeepyadav/Desktop/AI-Portfolio`. Run `npm install && npm run dev`.
2. **Desktop & mobile screenshots** — `docs/screenshots/home-desktop.png`, `home-mobile.png`, `lab-desktop.png`, `lab-mobile.png` (captured from the production build at 1440×900 and 390×844).
3. **Functional 3D Evaluation Lab** — `/lab` and the homepage section. Six synthetic scenarios; verdicts computed by `src/lib/evaluation.ts`, with a deterministic WebGL scene and a CSS fallback when WebGL is unavailable.
4. **Three verified case studies** — `/projects/physiomotion-ai`, `/projects/devhub-ai`, `/projects/sandy-mac-ai-assistant`, with real screenshots, caveats, and status labels.
5. **Mercor experience + certificate** — Pyramid, Goldfish, Odin, and Dawn onboarding only; exact certificate title, verified URL, image, and ID.
6. **ATS résumé** — `../AI-Resume/AI_Evaluator_Resume.pdf` (1 page, selectable text, 7 working hyperlinks) and `.docx` (editable, same content). Copies also in `public/resume/`.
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

- **Not deployed.** The résumé portfolio link points to the existing live site `sandii087.github.io/developer-portfolio` so no placeholder appears. After deployment approval, change `site.portfolioUrl` in `src/content/site.ts`, regenerate the résumé with `../AI-Resume/build_resume.py`, and update the GitHub profile website field.
- **No public repository for Sandy Mac AI Assistant.** Email-based source request is provided. No link was invented.
- **PhysioMotion repository is private**; the live Vercel app is reachable and labelled. Some content is draft and explicitly not clinically validated; payment features are disabled test-mode scaffolding.
- **DevHub live demo was unreachable** during verification. The public repository is linked; the demo is not presented as a working button.
- **LinkedIn could not be independently verified** by automated fetch (HTTP 999 bot block); the URL is preserved from the original résumé and the existing live portfolio.
- **Mercor verification URL returned 403 to the scripted link checker**, but a direct page fetch returned the full "Verified credential / Sandeep Yadav is Mercor-certified" content. The certificate image is included locally.
- **OpenAI Academy credential pages are JS-rendered**; only the original résumé listing could be checked, not the displayed certificate body.
- **"Ask Sandeep" is static FAQ mode**, not a model-backed assistant. This is intentional: no API key, no data exposure, deterministic answers, per-IP rate limit (in-memory, so per-instance rather than globally distributed).
- **Playwright uses the local Google Chrome path** by default via `CHROME_PATH` / macOS default. Set `CHROME_PATH` for another machine.
- **First-load JS on the homepage is ~420 kB** because Three.js/R3F is bundled. Acceptable locally; could be trimmed later by route-splitting the 3D scene.

## Approval required before any public action

- Create/publish the `AI-Portfolio` GitHub repository under `sandii087`.
- Deploy to a public host.
- Change the GitHub profile README and website field.
- Insert a new portfolio URL into PDF/DOCX and any paid/external service activation.
