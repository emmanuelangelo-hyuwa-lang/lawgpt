# Handoff prompt for GPT Astra (high)

Paste everything below the line into the new session.

---

You are taking over **Codebook**, a hackathon project, from a previous coding agent (Claude Opus). You have full ownership of the repo for this handoff. Your job has two parts:

1. **Finish and tidy the product** so it looks like software a city would actually buy, not an AI demo, and so every screen supports a winning 90-second video and live demo.
2. **Make the presentations**: the judge pitch deck, the 90-second video script with a shot list, and Q&A prep.

Work carefully. Read before you change anything. The team's credibility rests on every number being real.

## 0. Who and what

- **Team:** Emmanuel Angelo-Hyuwa and Zhenghan Yang. (In git history Yang's commits show as "Mr.Shockwave".) Emmanuel built the factory pipeline, the statistics and the comparison harness with Claude Code. Yang built the web app shell, wrote the 28 golden test cases and the law/answers files, and ran an independent audit with ChatGPT/Codex that found real bugs (G-16, the literal-`true` rules, scoring leniency). Check `git log` before you write any roles slide and do not overstate either person's part.
- **Event:** c0mpiled-15 hackathon, theme from the YC Request for Startups, **"AI for Local Governments"**. Deliverables: a 90-second video and the GitHub URL.
- **Repo:** https://github.com/emmanuelangelo-hyuwa-lang/lawgpt (local: `~/Documents/Personal GitHub Projects/codebook`). Work on `main`. Pull before every commit, small commits, clear messages, push after each finished step.
- **What Codebook is:** a software factory that compiles a real city ordinance (Alhambra, CA Municipal Code §23.22.170 Home Occupations, verbatim in `laws/v1.txt`) into tested, traced permit-review code, plus a permit review copilot for city staff that uses that code. Pitch line in use: "City law in. Audited permit software out."

## 1. Read these first, in this order

1. `docs/SPEC.md`: the original single source of truth.
2. `CLAUDE.md` / `AGENTS.md`: working rules (same content).
3. `README.md`: current results, catch list, known gaps.
4. `docs/factory-v3-fixes.md`: what was wrong in v2, root cause, fix, and the held-out caveat.
5. `docs/experiment-small-model.md`, `docs/ambiguity-defaults.md`.
6. `data/memory/README.md`: the reviewer-memory backend (new, not yet wired into the UI).
7. `contracts/types.ts`, `contracts/fields.json`: the data contract.
8. The app: `app/src/app/{page.tsx,trace/,factory/,review/}`, `app/src/lib/data.ts`, `app/src/app/globals.css`.

## 2. Non-negotiable rules

- **Never invent law text, numbers, results, catches, quotes or sources.** Every number on a screen or slide must come from a file in the repo (`data/latest/*.json`, `app/src/data/**`, `data/approaches/**`) or a command you ran. If you cannot source it, leave it out.
- **Never fake a catch or a score.** Do not tune anything against the golden cases. Do not write golden cases yourself (you have seen the failures; held-out cases must come from a human who has not).
- **Do not change `contracts/`, the text of `laws/v1.txt`, or `golden/cases.json`** without the humans saying so.
- **Never commit secrets.** Keys live in `.env` (gitignored). Never print them.
- **No new frameworks.** Next.js 15 App Router, React 19, Tailwind 3, TypeScript, Zod. Small, boring, working code.
- **Honest framing is the strategy, not a weakness.** The factory ties a single agent on accuracy. Never imply otherwise. The claim is auditability: every decision is visible, tested, traced to a clause, and correctable by staff.
- If something is ambiguous, pick the simplest option that keeps the demo working and leave a `// TODO(decide):` note, then list it in your final report.

## 3. Current state (verified at handoff)

**Shipped run** (`data/latest`, run `run-20261205-184944`, model `gpt-6.1-sol`, factory v3):
43 clauses (32 operative), 57 requirements, 197 tests all passing, 32 of 32 operative clauses traced to requirement + test + code, 17 ambiguities flagged (1 answered by staff: R-30 hazardous materials; 16 use a recorded conservative default), 11 requirement corrections by the independent reviewer agent, 14 rules no application field can fail (listed as "Staff must verify", never counted as met).

**Scoreboard** on 28 human-written golden cases (`npm run compare`, exact McNemar tests, Wilson 95% intervals). Strict = also fails if any unrelated issue is raised.

| Approach | gpt-6.1-sol (lenient / strict) | gpt-5.4-mini (lenient / strict) |
|---|---|---|
| Single agent | 27 / 27 | 24 / 24 |
| Factory, no human answers | 19 / 0 | – |
| Factory v1 | 27 / 25 | 20 / 7 |
| Factory v2 | 27 / 26 | 20 / 7 |
| **Factory v3 (shipped)** | **28 / 28** | **25 / 25** |

Key paired tests: v3 vs single agent p = 1.00 on both models (lenient and strict): **a tie**. Strict v3 vs v2 on mini: 18 fixed, 0 broken, p < 0.001 (the factory's own record let us find and fix its mistakes). One staff answer to one flagged ambiguity (R-30) vs none: 8 vs 0, p = 0.008. **Caveat that must stay visible:** the v3 fixes were found by studying golden failures, so the 28 cases are no longer held-out for v3.

**Factory** (`factory/`, run with `npm run factory -- --law laws/v1.txt --city "Alhambra, CA" --title "Alhambra Municipal Code §23.22.170 Home Occupations"`): 8 stations: parse → extract (+ independent reviewer that sees every cited clause and every exception) → ambiguity gate (staff answers rewrite logic; reviewer memory lookup) → test writer (never sees code) → codegen (never sees tests; compile gate) → run + repair (blind adjudicator, regression revert) → trace auditor (untraced code deleted) → publish. LLM calls are cached in `.cache/` by prompt hash, so an unchanged run is fast and free.

**App** (`app/`, Next 15): pages `/` Results, `/trace` Law → Code, `/factory` Factory & catches, `/review` Review a permit. Review has server-side validation, a "Staff must verify" checklist, and a staff sign-off saved to `localStorage` only. Run: `cd app && npm run build && npx next start -p 3123`. If you see "Cannot find module './NNN.js'", stop any `next dev`, delete `app/.next`, rebuild.

**Reviewer memory** (`factory/memory.ts`, CLI `npm run memory`, tests `npm run memory:test`, 13 checks pass): append-only JSONL store (`data/memory/reviews.jsonl`, gitignored) of `ambiguity_answer` and `permit_correction` events plus approve/reject/supersede decisions. A record does nothing until a *different* reviewer approves it. Station 3 reuses an approved answer only on exact law hash + citation + source quote; `laws/answers.json` wins; disagreeing approvals are reported, not resolved; each run writes `memory-applied.json`. An approved permit correction only produces a candidate golden case (stdout). Verified: a run with no memory file is byte-identical to the shipped run; a run with one approved answer applied it and logged it.

**Gotchas**
- A factory run publishes into `data/latest` and `app/src/data/latest` and **deletes `comparison.json` and `scoreboard.json` there**. After any factory run either run `npm run compare` (then check the numbers did not change unexpectedly) or restore with `git checkout -- data/latest app/src/data/latest && git clean -fd data/latest app/src/data/latest`. Do not publish a new run as "shipped" unless the humans ask; the scoreboard is tied to `run-20261205-184944`.
- `data/runs/` is gitignored; `scripts/compare.ts` falls back to committed snapshots in `data/approaches/<id>/`.
- The app reads only from `app/src/data/`. It must build with `npm run build` in `app/` with zero errors.

## 4. Part 1: finish the unfinished parts (priority order)

Do these in order. Each one ends with: build passes, you clicked through it in a browser at 1440×900 and at 1920×1080, committed, pushed.

### 4.1 Wire reviewer memory into the review page (highest value: it is the "staff teach the system" story)

On `/review`, after a draft review is shown:
- Add **"This review is wrong"**: the reviewer picks the expected decision, ticks/unticks citations (offer the law's citations from `app/src/data/latest/clauses.json`), writes a reason, enters a reviewer label (role or initials only, never an applicant name). A server action calls `submitPermitCorrection` from `factory/memory.ts` with `original` taken from the `review()` result already computed server-side, `law` from `lawHashOfFile("laws/v1.txt")`, `runId` from `summary.json`.
- Importing `../../../../factory/memory` from the Next app is **untested**. Options: `experimental.externalDir: true` in `next.config`, or a tiny wrapper. Pick the one that builds cleanly; do not duplicate the logic. Resolve the store path absolutely (repo root + `data/memory/reviews.jsonl`) since Next runs from `app/`.
- After saving, show the **persisted** record back (event id prefix, law version + short hash, run id, status "Submitted, needs a second reviewer").
- Add a small **Staff feedback** page (`/feedback`) listing records via `list()` with status, and Approve / Reject buttons that call `decide()` with a different reviewer label. Show the self-approval refusal message if the same label is used. For approved permit corrections show the candidate case JSON (from `candidateCase`) with the label "Candidate test case: not added to the golden set until a person accepts it."
- Optionally on `/trace`, for a requirement whose ambiguity used a default, an "Answer this" box that submits an `ambiguity_answer`. Make clear it applies on the **next factory run** after approval, not instantly.
- Keep the existing localStorage sign-off, or move signed reviews server-side into a separate file if trivial; say which in the report. Do not put signed letters into the memory store (different schema).

### 4.2 Make the demo path one click at a time

- Named sample applications on `/review` (e.g. "Garage craft workshop (allowed by §(E)(2))", "Stores pool chemicals", "Cottage food, 2 employees"), built from fields only, no personal names. Each must give the decision the published rules actually return; check by running it.
- Every cited issue in a review links to `/trace?req=R-xx` (or `?clause=`) and `/trace` honours that query param.
- `/trace?req=R-30` opens directly on the staff-answered rule.
- On `/factory`, each catch-log row and correction links to its clause on `/trace`.
- Remove dead ends: every page has a clear next click for the demo order (Results → Review → Trace → Factory → Feedback).

### 4.3 UI tidy-up: make it look like civic software, not an AI demo

Current design: stone/teal Tailwind palette, "eyebrow" labels above every heading, card grids, a big hero line. That combination reads as generated. Target the feel of a well-made government tool (think gov.uk / USWDS / a good municipal code site) with a little more polish:
- **Typography:** law text in a serif (EB Garamond or the system serif), UI in one sans (Public Sans fits civic software), citations and logic in monospace. Clear size hierarchy; fewer font weights.
- **Remove AI tells:** eyebrow label on every section, identical rounded cards in grids, decorative gradients, emoji, vague marketing copy ("seamless", "powerful", "revolutionize"), em-dash-heavy sentences, everything centred. Prefer left-aligned documents, plain tables with real borders, ruled sections, and generous whitespace.
- **Copy:** write as a city planner would read it: "Decision: corrections needed (2 issues)", "Clause §23.22.170(E)(3)", "Staff must verify". Short, specific, no hype. Keep the honest statements (the tie, the held-out caveat) visible but calm.
- **Data first:** the Results page should lead with the comparison table and the one significant finding, not a slogan. Every number pulled from data files (grep for hard-coded numbers and remove them).
- **Status colours** only for meaning (pass, fail, staff must verify, flagged), consistent across pages, AA contrast.
- **Video-ready:** readable at 1080p from a screen recording: body ≥ 16px, key numbers large, no tiny grey text carrying meaning, no layout shift on load.
- Keep it accessible: real `<table>`, labels on inputs, focus states, keyboard navigation for the review form.
- Do not change what any page claims. Restyle and restructure only, unless a claim is wrong (then fix it from the data and note it).

### 4.4 Things you must NOT do in Part 1

- Do not write new golden cases or change existing ones. Instead leave `docs/HELD_OUT_CASES.md` telling Yang exactly how to add 10–20 new cases written without looking at the failures, and how to score v3 on them with `npm run compare`.
- Do not try to make the small model pass G-13/G-17/G-27. That would be tuning on the test.
- **Amended-law demo** (re-run on a changed ordinance and show the diff) would be the strongest government story but needs law text. Do not invent an amendment. Either find a real historical amendment of §23.22.170 with a source, or ask the humans to approve a clearly labelled "Hypothetical amendment, not real law" file before building it. Until then, skip it and list it in the report.

## 5. Part 2: the presentations

Produce, in a new `presentation/` folder:
1. **Pitch deck** for judges, 10–12 slides, presented in about 3 minutes, with speaker notes on every slide. Deliver as a PPTX (and a PDF export) unless you have a better format the humans can present from; say which.
2. **90-second video script** with a shot list: timecodes, what is on screen (which page, which click), voice-over line, on-screen text. It must be recordable from the real app with no mockups.
3. **Q&A prep**: the 12 hardest questions a technical judge would ask, each with a 2-sentence honest answer citing the file that backs it.
4. A **one-paragraph submission description** for the hackathon form.

### 5.1 Narrative the team wants

The humans want the story to open from **formal verification of mathematics** and connect it to law. Their framing, in their words: an AI-assisted proof was checked by Lean (a proof assistant), "built on just three lemmas", so nobody had to argue about whether an unreadable thousand-line proof was correct: the small trusted checker settles it. Codebook applies the same idea to law: the "lemmas" become the clauses of an ordinance, and agents translate them into code that is checked, not trusted. They specifically mentioned the **Riemann hypothesis** and a researcher at **Anthropic**.

**You must verify this before it goes on a slide.** As of the previous agent's knowledge (mid-2026), the Riemann hypothesis was unproven, and it could not confirm any AI-assisted, Lean-checked proof of it, nor the "three lemmas" detail or the Anthropic researcher. If you find a primary source (paper, official announcement, Lean repository) dated after that, cite it on the slide and in the notes. **If you cannot verify it, do not claim it.** Use the same hook with well-documented cases instead, for example: the Kepler conjecture (Hales' proof, formally verified by the Flyspeck project), the Four Colour Theorem (formalised in Coq by Gonthier), the Liquid Tensor Experiment (Scholze's challenge, verified in Lean), and AI systems producing Lean-checked competition proofs. Check each one you use.

**Keep the analogy honest; it is stronger that way:**
- Lean's strength is a *small trusted kernel* that checks every step. Codebook's equivalent is a small set of deterministic gates plus a full trace: every clause → requirement (with its exact source quote) → tests written blind → code written blind → all tests pass → untraced code deleted.
- The difference: tests sample behaviour, proofs cover all cases; and turning law into requirements is not provable, it is *reviewed*. That is exactly where Codebook puts people: the ambiguity gate sends every undefined legal term to staff, and one staff answer fixed 8 of 28 cases (p = 0.008). Say this out loud; judges who know verification will respect it and punish an overclaim.
- **Separation of duties, borrowed from the software development life cycle:** each agent owns one stage; the test writer never sees the code, the coder never sees the tests, an independent reviewer re-reads the law, and no agent reviews its own work. They all read and write one shared record (the run folder: `requirements.json`, `tests.json`, `trace.json`, `catches.json`), so information flows freely while judgement stays separated. Describe it as a shared record, not a database, unless you change the code.

### 5.2 Story arc (suggested; improve it)

1. **Hook** (math → law): a proof nobody can read, settled by a checker nobody argues with. Laws are the same problem: cities turn ordinances into permit software by hand, and nobody can show the software matches the law.
2. **Problem, concretely:** home-occupation permits in Alhambra, CA; staff checklists; a single AI agent can draft a checker, but its interpretations are invisible.
3. **What we built:** the 8-station factory and the staff copilot. One diagram.
4. **Live product moment:** an application in, a cited draft letter out, "Staff must verify" list, click a citation to see clause → requirement → tests → code.
5. **The R-30 story** (best moment): left alone, the factory's cautious default rejected every applicant on an undefined term ("customarily found"); because it flagged the term instead of hiding it, staff answered in one line; 19 → 27 of 28, p = 0.008.
6. **Honest results:** ties a single agent on accuracy (p = 1.00). What it adds: 197 tests, 100% trace, 17 surfaced interpretations, 14 items staff must check, and a record precise enough to fix its own mistakes (v2 → v3: 18 fixed, 0 broken on the small model, p < 0.001).
7. **Staff teach it:** reviewer memory: corrections are recorded, need a second reviewer to approve, and only exact matches on the same law text are reused. Nothing becomes law by being said once.
8. **Why now / who buys:** city planning and permitting departments, decision support for staff, starting with high-volume permits; the same factory for the next ordinance.
9. **Team** (Emmanuel Angelo-Hyuwa, Zhenghan Yang) and how two humans and two AI stacks worked under the same separation-of-duties rule.
10. **Close:** "Law in, audited software out. Built for City Hall."

Keep "limits" as a backup slide (one law, 28 cases, golden set no longer held-out for v3, decision support only, extraction is the weak link).

### 5.3 Judges

The humans will send information about the judges. When it arrives, tailor emphasis to each judge's background (e.g. YC partners: market, buyer, wedge; government/civic-tech: staff workflow, accountability, procurement; ML/verification researchers: the statistics, separation of duties, the honest analogy). Add a short "judge map" note in `presentation/judges.md`: judge, what they likely care about, which slide answers it. Until then, write for a mixed technical/YC panel.

### 5.4 Make it captivating without making anything up

- Open on a concrete moment, not a definition. One idea per slide. Large numbers, few words.
- Use real artefacts as visuals: a real clause with the quoted words highlighted, a real diff from the reviewer's catch log, the real trace for R-30, the real p-value table. Screenshots must come from the running app.
- Visual style should match the tidied app (civic, typographic, restrained), not a generic AI gradient deck.
- The existing draft deck (built earlier as a claude.ai artifact, which you cannot open) used this outline: cover, problem, insight, product, SDLC, stations, trace, headline table, accuracy chart, stats, R-30, R-24 (small-model failure), reviewer diffs, catch table, team, limits, next, video, Q&A. Reuse what helps; you do not have to keep it.
- The previous video script draft (keep the honest edits): home-occupation permit, not building permit; "accuracy ties" rather than "more reliable"; no claim about updating rules when the law changes (not demoed); mention what staff must still verify; 197 tests, every clause traced, 17 hidden interpretations made visible, one staff answer fixed 8 cases.

## 6. How to work

- Start by running: `npm install` (root and `app/`), `npx tsc -p .`, `npm run memory:test`, `npm run compare` (should reproduce the numbers above from committed snapshots without LLM calls), and `cd app && npm run build`. Report anything that does not match section 3 **before** changing code.
- Commit after each subsection with a clear message; push to `main`.
- Verify every UI change in a real browser (production build), at 1440×900 and 1920×1080, and take screenshots into `presentation/screenshots/` for the deck.
- Do not run the factory unless a task needs it; if you do, handle the publish gotcha in section 3.

## 7. Final report (what to hand back)

A short report with: what you built and changed (by commit), what you verified and how (commands and results), screenshots list, every `TODO(decide)` and open question for the humans (judges info, amended-law demo, held-out cases, the Riemann/Lean claim and whether it was verified, with sources), and anything you found that contradicts section 3.
