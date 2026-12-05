# Codebook demo handoff

Open the [judge deck](Codebook.pptx) in PowerPoint for speaker notes, or use the [PDF](Codebook.pdf) for projection. Slides 1–10 are timed for three minutes. Slide 11 is a backup for questions.

- **[Final 90-second read-along script for both of us, with face-cam, screen and slide shots](VIDEO_SCRIPT_FINAL.md)**
- [Earlier voice-over-only script](video-script.md)
- [Twelve judge questions with sourced answers](questions.md)
- [Submission paragraph](submission.md)
- [Mixed-panel judge map](judges.md)
- [Held-out evaluation instructions for Yang](../docs/HELD_OUT_CASES.md)

## Run the demo

From the repository root, install the locked dependencies with `npm ci` and `npm ci --prefix app`. Build with `npm run build --prefix app` and start with `npm run start --prefix app -- --hostname 127.0.0.1 --port 3123`. Open [Results](http://127.0.0.1:3123) and follow the shot list. The live app needs both the root and app dependencies.

**Review flow.** Results → Review a permit → Pool chemical storage → Review application → Trace R-30 → Factory & catches → Inspect corrections → Staff feedback. The trace page also accepts a requirement ID or a clause ID in the URL.

| Named application | Draft returned by the shipped rules |
| --- | --- |
| Garage craft workshop | Approved with a separate staff checklist. |
| Pool chemical storage | Corrections needed. R-30 cites §23.22.170(E)(8). |
| Cottage food, two employees | Corrections needed. R-43 and R-44 both report the same limit in §23.22.170(F)(3). |

The cottage-food result is a reproducible defect. Strict scoring compares decisions and related citations, so a duplicate citation can still pass. The app preserves both original issues and lets a reviewer explain the duplication. No demonstration feedback is preloaded.

## Changes and verification

| Commit | Change |
| --- | --- |
| `2d71d79` | Staff can submit permit corrections, inspect the saved receipt and have a second reviewer decide them. Approval exposes a candidate test. |
| `bf47155` | Added named applications, linked issues and catches to their traces, and made trace selections shareable. |
| `dfeeff8` | Reworked the five pages for a planning desk, brought the paired scores and caveat forward, and added an answer form for defaulted interpretations. |
| `c34eb52` | Added a blinded evaluation protocol and rehearsed the scoring procedure in a disposable clone. |
| Presentation package | Judge deck, PDF export, recording script, Q&A, submission paragraph and mixed-panel map. |

- Root TypeScript passed with `npx tsc -p .`. All 13 existing memory checks passed with `npm run memory:test`. The Next production build passed with `npm run build --prefix app`.
- Replayed all 197 published rule tests against the 57 shipped functions using the runner’s application defaults and exception semantics. All matched the recorded results.
- Ran `npm run compare` from the committed snapshots. Every case, comparison and aggregate matched the published comparison JSON. On this Windows checkout the harness could not replace an existing generated app file, so the verified scoring instructions use a disposable checkout with empty output directories.
- Exercised the production build in Chrome at 1440×900 and 1920×1080. Checked the named samples, direct requirement and clause links, submitted correction, pending receipt, self-approval refusal, second-reviewer approval and rejection, candidate JSON, ambiguity-answer submission and local sign-off after reload. Browser tests wrote to a temporary feedback store.
- Opened the 11-slide deck in PowerPoint, exported the PDF and inspected the rendered slides. Presenter notes include timings and evidence files. The PDF contains the slides only.

### Screenshots

| Screen | 1440×900 | 1920×1080 |
| --- | --- | --- |
| Results | [Results](screenshots/results-1440.png) | [Results](screenshots/results-1920.png) |
| Cited draft | [Review](screenshots/review-1440.png) | [Review](screenshots/review-1920.png) |
| Staff-answered R-30 | [Trace](screenshots/trace-1440.png) | [Trace](screenshots/trace-1920.png) |
| Expanded K-001 correction | [Factory](screenshots/factory-1440.png) | [Factory](screenshots/factory-1920.png) |
| Empty feedback queue | [Feedback](screenshots/feedback-1440.png) | [Feedback](screenshots/feedback-1920.png) |

## Decisions and remaining limits

- The pitch is for a mixed technical, civic and startup panel. It uses the published run `run-20261205-184944`. The city records a real 2025 zoning amendment, Ordinance 4844. The team chose the shipped-run demonstration and has no measured before/after amendment result. [City adoption record](https://www.alhambraca.gov/733/Alhambra-Zoning-Code)
- Levent Alpöge reported working with Claude on the Riemann hypothesis on November 20, 2026. Andrew Sutherland’s verification record reports independent kernel acceptance and three standard Lean **axioms**. The pitch uses the documented claim. [Author’s announcement](https://alpo.ge/remark.pdf) · [MIT verification](https://math.mit.edu/~drew/grh/)
- Staff sign-off stays in browser local storage. Reviewer feedback uses the existing local JSONL backend. The labels in this demo are self-entered. An approved ambiguity answer can apply only on a later eligible run, and configured law answers retain precedence. [Memory policy](../data/memory/README.md)
- A blind human author still needs to supply 10–20 fresh applications. Yang can coordinate the exercise and score the frozen labels with the [tested guide](../docs/HELD_OUT_CASES.md).
- The two existing `TODO(decide)` markers cover the factory CLI’s missing-city fallback and duplicate clause-label suffixes. Both predate this handoff. The shipped run supplies its city and uses its published clause IDs.
