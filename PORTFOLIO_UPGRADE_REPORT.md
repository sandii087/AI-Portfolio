# Sandeep Yadav — Advanced Interactive Agentic AI Portfolio V3.0

**Upgrade report** · 2026-12-21 · Branch `feat/agentic-portfolio-v3`
Baseline: `main` at `c1c94db` (V2) · Live (unchanged during this upgrade): https://sandeep-ai-portfolio.vercel.app

Status labels used below: `IMPLEMENTED AND VERIFIED`, `IMPLEMENTED BUT NOT LIVE-VERIFIED`, `PARTIALLY IMPLEMENTED`, `BLOCKED`, `NOT IMPLEMENTED`. “Verified” means executed and observed in this environment (unit/e2e/production-build/browser checks), not merely compiled.

| Area | Status |
|---|---|
| V2 features preserved (3D hero, sphere, portrait, assistant, lab, case studies, résumé/credentials) | IMPLEMENTED AND VERIFIED |
| 32-tool application registry + `/api/tools` | IMPLEMENTED AND VERIFIED (application-side) |
| Rival agent + 5 specialists + knowledge (management-side) | IMPLEMENTED AND VERIFIED (configuration read back via MCP) |
| Rival A2A agent card | IMPLEMENTED AND VERIFIED |
| Rival live `message/send` from the website | BLOCKED (no runtime API key; billable call needs owner approval) |
| Gemini fallback | IMPLEMENTED BUT NOT LIVE-VERIFIED (no key in this environment) |
| Recruiter Mode | IMPLEMENTED AND VERIFIED |
| Evaluation Lab (24 scenarios, compare/custom/report) | IMPLEMENTED AND VERIFIED |
| AI control of 3D scene / sphere / cards | IMPLEMENTED AND VERIFIED (browser e2e) |
| Voice input/output | IMPLEMENTED BUT NOT LIVE-VERIFIED (feature-detected browser APIs; no mic in headless tests) |
| Assistant token streaming | NOT IMPLEMENTED (JSON responses; Stop aborts the in-flight request — labelled honestly in UI) |
| GitHub public activity section | IMPLEMENTED AND VERIFIED (live dev-server fetch + honest fallbacks unit/e2e tested) |
| SEO / security headers | IMPLEMENTED AND VERIFIED (production server responses inspected) |
| Lighthouse scores | NOT MEASURED (no scores claimed) |
| Vercel preview deployment | See §21 (attempted after local verification; production promotion requires owner approval) |

---

## 1. Original architecture and functionality audit

Stack (unchanged): Next.js 15.5.31 App Router, React 19, TypeScript, Tailwind CSS 3, Three.js / React Three Fiber (hero), Framer Motion. Single data source `src/content/portfolio-data.json` plus `src/content/tech-stack.ts` and `src/content/evaluation-scenarios.ts`.

V2 components audited before changes: `HeroScene` (R3F particle network, pointer drag/inertia, reduced-motion), `StackSection` technology sphere (Fibonacci DOM nodes, auto-rotate, drag/touch, keyboard, pause, details panel), `TiltPortrait`, `Assistant` (Cmd/Ctrl+K, terminal commands, Gemini-or-local), `EvaluationLab` (6 synthetic scenarios), project cards/case studies, credentials (6), résumé PDF, responsive layout, dark mint design system (`globals.css` glass utilities).

Baseline artefacts captured before implementation in this upgrade series: production screenshots at 1440×900, 1920×1080, 1024×768, 390×844, 360×800 (`docs/baseline/`, local workstation, gitignored like other screenshots), baseline tag `portfolio-v2-baseline` and backup branch `checkpoint/v3-baseline` created from `c1c94db`.

## 2. Existing features preserved

All preserved and covered by the retained V2 e2e tests (now 76 e2e tests total, desktop + mobile):

- Interactive 3D hero particle network (drag, inertia, mouse-follow, reduced-motion canvas still renders).
- Technology sphere: auto-rotation (frame/style change asserted in e2e), drag, touch, keyboard arrows, pause/resume, category highlight, per-technology details, shared data source with the list view.
- Tilt portrait (fixed image path bug ` /portrait/...` → `/images/sandeep-portrait.webp` found by the no-console-errors test).
- Assistant keyboard behaviour (Cmd/Ctrl+K toggle, Escape close, context follow-ups, terminal commands such as `help`).
- Evaluation Lab original six scenarios and deterministic `computeVerdict` engine (first six fixtures unchanged).
- Project cards order/titles, DevHub launch URL, PhysioMotion demo URL, résumé links (exactly 2), credential count/links (exactly 6), forbidden-claim strings still absent.
- Responsive layout with no horizontal overflow at 390px (and checked at 360px), reduced-motion support, dark mint aesthetic.

## 3. Existing 3D animation verification

Not canvas-presence only. Evidence:

- Playwright e2e screenshots the hero `<canvas>` twice ~1.2s apart and asserts the PNG bytes differ (animation actually renders frames), on desktop and mobile projects.
- Production-build screenshot run (this session, `next start` on port 3100): at all five required viewports (1440×900, 1920×1080, 1024×768, 390×844, 360×800) canvas frames changed between captures, page errors: none, horizontal overflow: 0px.
- Sphere pause verified by freezing a node’s inline `style` across 650ms while paused; drag/keyboard verified to resume/override.
- AI manual-override verified: pointerdown on the hero canvas clears AI pause/highlight/speed (`data-scene-*` attributes return to defaults); sphere drag clears AI rotation/focus.

## 4. UI/UX improvements

Kept the existing identity (deep charcoal, mint accent, glass). Additions: `/recruiter` page, Evaluation Lab tabs, command palette, architecture diagrams on cards + case studies, Sandy simulator, GitHub section, upgraded assistant panel (activity, actions list, provider badge, voice controls). Contrast defects found by axe (low-opacity text in Recruiter/GitHub sections, palette button label) were raised to passing opacities/labels. No fake statistics, skill bars, testimonials or logos added. A mobile sphere-label overflow (long MCP label, +47px) was fixed by widening the label margin on narrow viewports and verified 0px overflow at 360/390px.

## 5. Rival agents actually created

Verified read-back via Rival Account MCP on 2026-12-21 (`list_agents`, `get_agent`):

- **Sandeep AI — Engineering Portfolio Assistant** — id `fef3e609-0b89-4af1-9da4-3ee139378025`, slug `sandeep-ai-engineering-portfolio-assistant`, status `active`, independent of the PhysioMotion and Sandy agents (separate ids confirmed in the same listing).
- Five specialist sub-agents attached (read back from `get_agent`):
  - Portfolio Professional Profile Agent (`a884e44f-a6d8-4604-9978-4e5bef6e624a`)
  - Portfolio Project Architecture Agent (`c0f3136b-8dfe-4dd1-94d1-feba4382d8b8`)
  - Portfolio AI Evaluation Agent (`f98f741b-ddeb-40b6-a219-6543740a7e97`)
  - Portfolio Recruiter Assistant (`1fe2df78-81d1-4e49-8c4e-82cf578c1938`)
  - Portfolio Interactive Website Controller (`e174effc-d7f8-4a72-a274-a2ec67f42a83`)
- Six verified text knowledge entries attached (read back: 6 × type `text`).
- Agent instructions enforce verified-evidence-only answers, no fabricated metrics/years, no Mercor confidential detail, and no claim of tool execution without a tool result.

Status: IMPLEMENTED AND VERIFIED (management-side configuration). Live behaviour (replies/delegation quality) is NOT live-verified — see §11.

## 6. Rival workflows actually created

- **Portfolio Recruiter Evidence Brief (draft)** — id `2ceb6fc7-7c25-41b0-b251-2708f831287f`, slug `portfolio-recruiter-evidence-brief-draft`, `active: false`, version 1, manual-trigger → portfolio agent → result design. Read back via `get_workflow` this session. **Never run.** Running it is billable and needs owner approval (§24).

Status: IMPLEMENTED BUT NOT LIVE-VERIFIED (draft exists; execution unverified and not attempted).

## 7. MCP tools discovered and used

Discovered via the Rival Account MCP tool catalog (`search`). Read-only/management tools used across setup and this verification pass: `list_agents`, `get_agent`, `list_api_keys` (metadata only — secrets never returned/printed), `get_run_balance`, `get_subscription`, `search_my_tools`, `get_workflow`, `list_agent_runs`, `search_endpoints`. Agent/knowledge/workflow creation and attachment were performed with the corresponding management create/update operations during setup.

Billable execution tools **not** used: `chat_with_agent`, `run_workflow`, `run_function`. `list_agent_runs` for the portfolio agent returned `null` (no runs recorded).

## 8. Application tools implemented

`src/lib/tool-registry.ts` — 32 typed, schema-validated, allowlisted tools, each with structured input schema, timeout, structured output and safe errors. Executed via `executeTool` (also exposed server-to-server at `POST /api/tools`):

- Professional (7): `search_portfolio`, `get_professional_profile`, `get_education`, `get_experience`, `get_credentials`, `get_resume`, `get_contact_information`
- Project intelligence (7): `list_projects`, `get_project_details`, `get_project_architecture`, `get_project_technology_stack`, `compare_projects`, `get_project_evidence`, `get_public_github_activity`
- Recruiter intelligence (5): `match_job_description`, `get_skill_evidence`, `identify_evidence_gaps`, `generate_interview_questions`, `generate_professional_summary`
- Interactive control (7): `navigate_portfolio`, `highlight_project`, `focus_technology`, `rotate_technology_sphere`, `control_3d_scene`, `reset_3d_view`, `open_project_demo` — these validate and return structured actions (`executed:false` server-side by design); the browser controller applies them.
- AI evaluation (6): `evaluate_agent_trace`, `verify_tool_execution`, `detect_unsupported_claims`, `compare_agent_responses`, `run_evaluation_scenario`, `generate_evaluation_report`

## 9. Rival tools registered and attached

Honest breakdown:

- Implemented in application code: **32 / 32**
- Registered/attached as Rival function tools on the agent: **0** — `get_agent` read-back shows no attached tools/functions and `integrations: []`. Direct function registration was not completed; the secure application-side bridge is used instead (`/api/tools` + server-side `executeTool` inside the assistant service, with the Rival agent prompted to answer only from verified knowledge/context and never claim execution without a result).
- Successfully called by Rival (live): **0 verified** (no live `message/send` has been made — §11).
- Verified end-to-end through the application: all read/evaluation tools via unit tests; interactive tools via browser e2e (§10).

Status: PARTIALLY IMPLEMENTED (bridge works application-side; native Rival function attachment remains BLOCKED pending a runtime credential/path confirmed with Rival).

## 10. Actual tool execution results

- Unit: 12 files, **184/184 tests pass**, including per-tool schema/execution tests for all 32 tools, unknown-tool rejection (404), invalid-input rejection (400), extra-field rejection, optional `x-portfolio-tool-key` acceptance without leakage, and route-level tests for `/api/ask`, `/api/tools`, `/api/recruiter`, `/api/github` (bounded bodies, thresholds, cache behaviour with mocked fetch).
- Assistant local-fallback path actually executes `search_portfolio` server-side; the activity payload reports registered=32 and the tools actually called (e2e asserts “32 tools registered” and shows the real called list — it never claims uncalled tools ran).
- Browser e2e verified interactive execution: pause/highlight/slow/reset of the 3D scene, sphere pause/rotate/focus/reset, project-card highlight, and case-study navigation, each with manual-input override assertions.

## 11. A2A runtime verification

- Agent card verified this session: `GET https://cortexone-api.rival.io/api/v1/a2a/agents/sandeep-ai-engineering-portfolio-assistant/.well-known/agent-card.json` returns 200 with a `JSONRPC` interface at the same base URL, `streaming: true`, input/output `text/plain`.
- Adapter implemented server-side in `src/lib/providers.ts`: JSON-RPC v0.3 `message/send`, `A2A-Version: 0.3`, 20s timeout, allowlisted host `cortexone-api.rival.io` and path `/api/v1/a2a/agents/<slug>`, requires both `RIVAL_PORTFOLIO_AGENT_URL` and a runtime key (`RIVAL_PORTFOLIO_API_KEY` or `RIVAL_API_KEY`). Unit-tested with mocked fetch (success parsing, HTTP-error mapping, timeout/abort, unconfigured skip). No credential or raw provider payload reaches the client.
- Live `message/send`: **not executed**. Blockers: (a) no portfolio-agent runtime API key exists/issued (management key has `build/read` builder scopes and must never be shipped; earlier attempts to mint an agent key via `POST .../a2a/keys` required an existing API-key id and `POST .../embed/key` returned 404); (b) a live call is billable and needs owner approval (§16/§24).

Status: card IMPLEMENTED AND VERIFIED; live messaging BLOCKED.

## 12. Knowledge base implementation

Single source of truth remains `src/content/portfolio-data.json` (+ tech-stack and evaluation-scenario content) with deterministic keyword retrieval (`search_portfolio`, assistant local search → `src/lib/assistant.ts`/`knowledge.ts`), source attribution on answers, and honest “no verified information” fallbacks. The same verified text was attached to the Rival agent as six knowledge entries (§5). No embeddings/vector search is claimed (free-tier deterministic retrieval is the implemented mechanism). Unverified tech claims were softened/removed (`src/content/tech-stack.ts`); salary/company/years questions return honest refusals (e2e-asserted).

Status: IMPLEMENTED AND VERIFIED (deterministic retrieval path).

## 13. Recruiter mode implementation

`/recruiter` + `POST /api/recruiter` (≤16 KB body, ≤6000-char description, in-memory only, not stored — disclosed in UI). Eight role presets (AI Agent Engineer, Forward Deployed Engineer, Applied AI Engineer, AI Evaluation Engineer, Software Engineer, Full-Stack Developer, Backend Developer, AI Automation Engineer) plus free-text job descriptions. Output: per-requirement documented/insufficient-evidence status with evidence links, explicit gap rules (e.g. cloud/Kubernetes evidence gap, no years-of-experience inference), interview questions, copyable/downloadable evidence brief (`.md`), and audience/length professional summaries. Any matched gap rule forces `insufficient-evidence` even if a generic keyword matched. No ATS percentage, ranking or hiring prediction anywhere (e2e asserts no `\d+%` in results).

Status: IMPLEMENTED AND VERIFIED.

## 14. Evaluation Lab improvements

24 synthetic scenarios (original 6 first and unchanged; distribution: 5 pass, 5 needs-review, 14 fail), all evaluated by the deterministic `computeVerdict` engine with expected/computed match asserted in unit tests. `/lab` provides: trace explorer with search/category/verdict filters and scenario group, side-by-side structural comparison, bounded custom-trace evaluation (flat-JSON tool args enforced; unknown checks held for human review), and deterministic report export (Markdown/JSON, current/filtered/active scope, copy + download `agent-evaluation-report.md|json`, `repeatable:true`). Everything is labelled synthetic demonstration data; no Mercor material is used. Homepage teaser unchanged in spirit (no rule trace leaked to `#top`/`#lab` teaser — e2e asserts).

Status: IMPLEMENTED AND VERIFIED.

## 15. Voice interaction implementation

Assistant toolbar: push-to-talk speech-to-text via feature-detected `SpeechRecognition`/`webkitSpeechRecognition`, read-aloud text-to-speech with stop/cancel, `aria-pressed` states, and an in-panel disclosure that browser speech uses the browser’s speech service. Typed input remains the default fallback; unsupported browsers degrade silently to typing. No always-on recording, no paid voice service. `Permissions-Policy: microphone=(self)` is set in production headers.

Status: IMPLEMENTED BUT NOT LIVE-VERIFIED (headless CI Chrome cannot exercise a real microphone; logic is feature-guarded and the controls/disclosure are e2e-visible).

## 16. Security and privacy controls

Verified on the production build (headers inspected on `/`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(self), geolocation=()`, `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: off`, `X-Permitted-Cross-Domain-Policies: none`, `Cache-Control: no-store` on API routes.

Controls: server-only secrets (`.env.local` holds only `PORTFOLIO_TOOL_API_KEY` + `RIVAL_PORTFOLIO_AGENT_URL`; management key never used at runtime); bounded request bodies (ask 8 KB, tools/recruiter 16 KB) and field bounds; per-IP in-memory rate limits (production: ask 30/min, tools 60/min public / 240 keyed, recruiter 20/min, github 30/min); prompt-injection screening before any provider call (tested: provider never invoked, no secret echoed); allowlisted actions re-validated in the browser controller (forged events dropped); safe markdown rendering (no `dangerouslySetInnerHTML`); JSON-LD `<` escaping; GitHub client fixed to account `sandii087` (no user-controlled URLs); no conversation/job-description storage. Rate limits are per server instance (documented limitation, not a distributed quota).

Status: IMPLEMENTED AND VERIFIED (within the stated in-memory limitation).

## 17. Performance measurements

Production build (`next build`, Next 15.5.31): 11 routes generated. First-load JS: `/` 172 kB, `/lab` 173 kB, `/recruiter` 161 kB, project pages 164 kB, shared 103 kB. Hero 3D remains a lazy `next/dynamic` (`ssr:false`) chunk with DPR capped at 1.75 and geometry/material reuse; sphere uses transform-only DOM nodes.

Lighthouse: **NOT MEASURED** in this environment — no scores are claimed.

## 18. Test results

All run 2026-12-21 in `/Users/sandeepyadav/AI-Agent-Lab/AI-Portfolio` (Node v26.15.0):

| Check | Result |
|---|---|
| `npm run typecheck` | PASS (0 errors) |
| `npm run lint` | PASS (0 warnings/errors) |
| `npm test` (Vitest) | PASS — 12 files, 184/184 tests |
| `npm run build` | PASS — 11 routes (see §17) |
| `npm run test:e2e` (Playwright, desktop + mobile) | PASS — 76/76 (incl. axe, console-error, canvas-frame, AI-control, recruiter, lab, palette, GitHub-fallback tests) |
| `npm run check-links` | PASS — 15/15 reachable or known bot-blocked (LinkedIn 999, “Introduction to Agents” credential 403 — both documented in V2 delivery) |
| `npm audit` | **10 findings**: 7 moderate, 1 high, 2 critical — `next`→`postcss` (high), `vitest`→`tinypool`/`@vitest/mocker` (critical), `eslint`→`glob` chain (moderate). Fixes require breaking majors (Next 16, Vitest 5, ESLint 10) and were **not** applied; recorded here honestly rather than hidden. No new dependencies were added by this upgrade. |

## 19. Browser verification results

Production build served locally; screenshots at 1440×900, 1920×1080, 1024×768, 390×844, 360×800 (`docs/after/*.png`) compared with baseline (`docs/baseline/*.png`): canvas frames change at every viewport, overflow 0px at every viewport, no page errors. Route screenshots captured for `/recruiter`, `/lab`, and all three case studies. Axe (WCAG 2a/2aa/2.1a/2.1aa): 0 serious/critical violations on `/`, `/lab`, `/recruiter`, `/projects/devhub-ai`, `/projects/sandy-mac-ai-assistant` (desktop + mobile e2e), plus a manual axe run with the assistant panel open (answer rendered) showing 0 violations. Screenshots are local artefacts (gitignored by repo convention) captured on this workstation.

Status: IMPLEMENTED AND VERIFIED (local production build; hosted preview pending §21).

## 20. Git commit hashes

Branch `feat/agentic-portfolio-v3` from `c1c94db`:

- `8146049` feat(server): allowlisted 32-tool registry, Rival/Gemini provider chain, bounded API routes
- `ba9f056` feat(ui): Recruiter Mode, 24-scenario Evaluation Lab, command palette, architecture diagrams, GitHub activity, SEO/headers
- `33904ee` feat(assistant): stop/retry/copy/activity/voice, allowlisted AI control of 3D/sphere, late-subscriber action replay, portrait + mobile-overflow fixes
- `5058a65` test(e2e): V3 flow coverage, AI-control assertions, extended axe routes
- Documentation commit(s) adding this report, `PROJECT_STATUS.md`, `TEST_REPORT.md`, README/DELIVERY updates (hash visible in `git log`; recorded in `PROJECT_STATUS.md` after commit).

## 21. Deployment URLs

- Production (unchanged by this upgrade): https://sandeep-ai-portfolio.vercel.app
- Preview: **https://ai-portfolio-fk9r2tc19-keeponn87-7349.vercel.app** (latest) — deployed on the existing Vercel project `ai-portfolio` (team `keeponn87-7349`) from `feat/agentic-portfolio-v3`; no duplicate project was created. Verified in a real browser at 1440×900 and 360×800: hero canvas frames change, `Ask NEXA` launcher, NEXA header with “Intelligent Portfolio Agent”, `nexa@portfolio:~$` prompt and greeting, no profile photograph in the assistant, 0px overflow, no console errors; `/recruiter` exposes “Reset analysis”. Recruiter Mode is session-only: results exist in the tab, “Clear results”/“Reset analysis” remove them (in-flight requests are aborted), and a reload shows none. **No production deployment was performed.** Promotion requires owner approval (§24).

## 22. Actual API usage and costs

- Rival: Free Personal Workspace plan. Run balance read back via MCP: total `0.9999918937` of the included balance — effectively unused. Portfolio-agent runs: none recorded. No workflow/function/chat execution performed. **Spend in this upgrade: $0. No top-up enabled or purchased.**
- Gemini: no key configured in this environment; no live calls made by this upgrade’s verification (all provider tests mocked).
- GitHub: unauthenticated public API via server cache (10-min in-memory TTL); no token required, none committed.
- Vercel: existing project only; preview on free tier (no new project, no paid services).

## 23. Remaining technical limitations

1. Live Rival messaging BLOCKED on a dedicated runtime API key (management key must never ship). Until then the site honestly answers via Gemini (if configured) or local search.
2. No Rival function tools attached to the agent (0); tool use is application-side via the bridge. The agent must not be described as “calling the 32 tools” until a live A2A test proves it.
3. Assistant responses are not token-streamed (Stop = abort in-flight JSON request).
4. Voice is browser-dependent (Chromium SpeechRecognition; Safari support varies) and not live-verified headlessly.
5. Rate limits/quotas are in-memory per instance — horizontally scaled deployments would need a shared store for strict global quotas.
6. 10 npm audit findings remain; remediation needs breaking major upgrades (Next 16 / Vitest 5 / ESLint 10) — a separate, deliberately-scoped change.
7. Lighthouse/Core Web Vitals not measured in this environment.
8. Architecture diagrams are conceptual renderings of verified descriptions (labelled as such), and the Sandy simulator is synthetic — neither executes real systems.

## 24. Exact manual owner actions required

1. **Rival runtime key (unblocks §11):** in the Rival dashboard create an agent-scoped runtime API key for *Sandeep AI — Engineering Portfolio Assistant* (do not reuse the OpenCode builder/management key). Then set server env in Vercel: `RIVAL_PORTFOLIO_AGENT_URL=https://cortexone-api.rival.io/api/v1/a2a/agents/sandeep-ai-engineering-portfolio-assistant` and `RIVAL_PORTFOLIO_API_KEY=<runtime key>`. (Earlier API attempts: `POST .../a2a/keys` needed an existing key id; `POST .../embed/key` returned 404 — dashboard issuance or Rival support may be needed.)
2. **Approve a billable live test (optional, after step 1):** confirm the estimated cost of one `message/send` (and/or running the draft workflow `2ceb6fc7-…`) against the remaining free run balance (~1.0 unit total, essentially unused) before any live Rival call is made from this project.
3. **Production promotion:** verify the Vercel preview URL (§21) against https://sandeep-ai-portfolio.vercel.app (especially 3D hero animation and sphere), then explicitly approve promotion of `feat/agentic-portfolio-v3` to production. No promotion has been performed.
4. **Gemini (optional):** confirm/set `GEMINI_API_KEY` in Vercel Production server env if live Gemini fallback is wanted; it is not set in the local environment used for this upgrade’s tests.
5. **Dependency audit decision:** schedule the breaking-upgrade pass for the 10 audit findings (Next 16, Vitest 5, ESLint 10) as a separate change if desired.
6. **Pre-existing:** set the GitHub profile “Website” field (needs `gh auth refresh -h github.com -s user` or manual entry at github.com/settings/profile) — unchanged from V2 delivery notes.
