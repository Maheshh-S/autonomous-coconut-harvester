# Veraxis Viva & Interview Prep

> **Suggested route:** start with `00-exam-writeup.md` for the required Aim, Objectives, Methodology, and Result/Outcome. Then read the 60-second project story, follow the project pipeline into models and hardware, and continue through backend, frontend, deployment, related work, and the glossary. Answers use plain language first, then a spoken response and follow-ups. Distinguish implemented software, simulated actors, and proposed hardware wherever you describe scope.

## The files (each teammate takes their part)

| File | Covers | Read it if you own… |
|---|---|---|
| [`00-exam-writeup.md`](00-exam-writeup.md) | Exam-ready aim, objectives, methodology diagram, results, limitations and common follow-ups | Written examination / project overview |
| [`01-story-and-timeline.md`](01-story-and-timeline.md) | Problem, versions V1→V5.2 with *why each change*, honest limits | The overall system / intro-conclusion |
| [`02-models-training.md`](02-models-training.md) | Two YOLOv8 models, datasets, Colab training, metrics and limitations | Perception / ML (deepest file) |
| [`03-hardware.md`](03-hardware.md) | Drone, edge boards, climber parts, sensors, India-2026 prices, integration contracts | Hardware / defense questions |
| [`04-backend.md`](04-backend.md) | FastAPI routes, data flow, matching, planner, `step(dt)`, state machine, score | Backend / logic |
| [`05-frontend.md`](05-frontend.md) | React twin viewer, WebSocket UI, i18n, IST time handling | Frontend |
| [`06-deployment.md`](06-deployment.md) | Docker, Vercel/Render/Neon, CI gates, every package defended | Deployment / infra |
| [`07-research-papers.md`](07-research-papers.md) | All 22 papers: what it does → outcome → what we took | Literature / related work |
| [`08-glossary-and-common-viva.md`](08-glossary-and-common-viva.md) | Terms, concise answers and common follow-ups | Everyone / quick revision |

Each question is tagged: ⭐ common question · ⭐⭐ deeper dig · 🔥 trap (a claim that needs careful explanation). Each answer opens on request. Diagrams sit beside the part they explain. Start with the short foundation, then study the detailed topic and its follow-ups.

**Illustrations:** The reader uses generated project diagrams and selected figures from the college report. Images load as their section is read.

---

## The 60-second project pitch (memorize this)

> "Veraxis is a digital twin platform for autonomous coconut harvesting. A drone survey feeds a YOLOv8 tree detector, and the detections become permanent tree records matched by GPS. Close-up inspection uses a second YOLOv8 model to classify coconuts as mature, potential or premature. Those counts become inventory snapshots; a planner builds an ordered harvest mission, and a simulated robot executes it under a state machine with WebSocket telemetry. The backend owns domain rules while the frontend presents farm and mission state. The platform demonstrates the survey-to-simulation software workflow; physical drone and climber integration remains proposed work."

---

## 🔥 Trap sheet: explain the report and implementation status clearly

| Topic | Report framing | Status to explain in the viva |
|---|---|---|
| Battery drain | 1%/real-second at 60× | **0.1/60 %/sim-s ≈ 1% per 10 real-s** (recalibrated V5.2) |
| Survey order | "boustrophedon" | Default is **SERIAL reading order**, 2×4 grid, >8 images → 422 |
| Return edges | "any state may divert to RETURNING" | **No CLIMBING/SCANNING/HARVESTING→RETURNING edge**, mid-task low battery fails the run |
| Determinism | "runs are deterministic" | `step()` is pure; **live runs are not bit-deterministic** (wall-clock dt), E1's 100/100 used fixed dt in the script |
| Matching shape | "IoU tiebreaker" | Box-size **ratio product**, not IoU; ≤4 m inclusive |
| Ripeness threshold | "conf 0.25 at inference" | Model called with **no conf**; inspection API post-filters <0.25 |
| Versions | AGENTS head `1c77165` | Git HEAD `8ee6e57`; project version **5.2**, deployed |

---

## Numbers cheat-sheet (quote confidently)

| Thing | Number |
|---|---|
| Matching radius / weights | 4.0 m · 0.7 GPS / 0.3 shape |
| Demo survey | 8 tiles → 243 detections → 243 trees |
| Tree detector | P .841 · R .843 · mAP@0.5 .877 · ~56 ms CPU |
| Ripeness (avg) | P .760 · R .747 · mAP@0.5 .783 · ~66 ms CPU |
| Datasets | 10,343 tree / 7,297 ripeness images (CC BY 4.0) |
| State machine | 8 states · 17 legal of 64 · 0 self-transitions |
| Timed actions | climb 2 s · scan 2 s · harvest 3 s |
| Score | `100·completion·(0.5+0.5·battery_econ)·status` (Run 23 = 85.2) |
| Routing | NN +5.6-9.2% over optimum (5-8 trees), worst 30.3% |
| Matching resilience | 0 duplicates ≤1.1 m error; 11 at 2.2 m; 19 at 4.3 m |
| Engine speed | 114,575-119,599 steps/s (single core) |
| Locales | 7 languages × 553 keys |
| Hardware station (plan) | about Rs 1,40,500 India 2026 estimate |

---

## Our defense stance (use everywhere)

Use the report's framing and distinguish what is implemented, simulated and proposed. State trade-offs with evidence, and label external research as external rather than a project benchmark. The cited YOLOv8/v11 comparison is from another study; we did not compare those models on our own data. The robot workflow is simulated; the physical climber is proposed. Accurate scope makes the project easier to defend.

For a final review, return to the exam write-up and the short project pitch. Keep the implementation status and evidence beside each claim.
