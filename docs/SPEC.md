# Codebook: SPEC (single source of truth)

Hackathon: c0mpiled-15 SanFransokyo #3, Dec 5 2026. Submission: 90 second demo video + GitHub URL. Deadline 20:30 JST.
Theme: build an AI agent software factory AND use it to build a product for a YC Request for Startups.
Our RFS: **AI for City Hall** (permits).

## One-liner

AI agents make mistakes when they turn laws into code. Codebook is a software factory that catches those mistakes, so a city can trust the software it ships.

## The two parts

1. **The factory**: city law text in, verified permit software out. A chain of stations where each one checks the one before. Every mistake a gate catches is logged in the **catch log**.
2. **The product**: a **permit review copilot** for city staff. A permit application goes in, a review letter comes out ("Approved" or "Corrections needed"), every issue citing the exact clause of the law. Staff check it and sign.

## The proof (what makes the factory essential, not decoration)

- **Catch log**: every real mistake an agent made during the build, which gate caught it, and the fix (with before/after).
- **Scoreboard**: a single agent ("here is the law, write a permit checker") vs the factory, both scored on a **golden test set** hand-written and hand-verified by a human from the law. Same model, same input fields.
- RULE: only real catches and real numbers. Never stage a mistake or round a number.

## Demo law

One real US city's **home occupation ordinance** (rules for running a business from home). Short (1 to 3 pages), several numeric limits, at least 2 exceptions, at least 1 undefined term. Saved verbatim in `laws/v1.txt`, with the source URL on line 1.

## Factory stations

| # | Station | LLM? | Output file (in `data/runs/<id>/`) | Gate |
|---|---|---|---|---|
| 1 | Clause Parser | no | `clauses.json` | every line of text belongs to exactly one clause |
| 2 | Requirement Extractor | yes | `requirements.json` | schema valid; every operative clause has at least 1 requirement |
| 3 | Ambiguity Gate | yes + human | `requirements.json` (ambiguity filled) | no open flags (answered in `laws/answers.json`, else default recorded) |
| 4 | Test Writer | yes, NEVER sees code | `tests.json` | at least 1 test per requirement; boundary tests at every numeric limit |
| 5 | Code Generator | yes, NEVER sees tests | `rules/rNN.ts` | compiles; each file has `// @implements R-NN` |
| 6 | Test Runner + Repair | runner no, repair yes | `test-results.json` | 100% pass; max 3 repair rounds per requirement, else escalate |
| 7 | Trace Auditor | no | `trace.json` | every requirement has code + test; no orphan code; every operative clause covered |
| 8 | Publish | no | copies run to `data/latest` and `app/src/data/latest` | only if 6 and 7 are green |

Plus scripts: `baseline.ts` (single agent), `score.ts` (golden set vs baseline and factory), `review.ts` (letter generation is deterministic, from rule results, no LLM).

Design rules:
- Independence: test writer never sees code, code generator never sees tests. The repair step sees only the failing case.
- Structured handoffs: every LLM output is JSON validated with Zod; invalid output = retry (and logged as a catch of type `schema_retry`).
- Deterministic gates: pass/fail comes from code (runner, regex/AST trace), not an LLM judging an LLM.
- One requirement = one pure function `(app: Application) => RuleResult`. The combiner `rules/index.ts` is written by the factory from a template (not by the LLM) and handles exceptions via `overrides`.
- Every station writes its output file and appends to `catches.json` when its gate blocks something.

## Catch types

`test_failure_repaired`, `test_disputed`, `orphan_code_removed`, `uncovered_clause`, `ambiguity_flagged`, `regression_blocked`, `schema_retry`, `compile_error_repaired`.

## Product: review letter

Input: an Application (fields from `contracts/fields.json`). Run every rule, combine, produce:
```
Decision: Corrections needed (2 issues)
1. Non-resident employees: 3. Limit is 1. (§5.12(B)(2))
2. Exterior signage is not permitted. (§5.12(B)(5))
Checked against Home Occupation Ordinance, version v1. 14 requirements, all verified by 41 tests.
```

## UI pages (Next.js in `app/`)

- `/` Dashboard: station strip (counts + status), catch log panel (expandable, shows before/after), scoreboard (baseline vs factory).
- `/trace` Law on the left, code on the right. Hover a clause to highlight its code and tests.
- `/review` Form generated from `fields.json`, 2 preloaded sample applications, submit gives the review letter.

## Repo ownership (to avoid merge conflicts)

- Emmanuel (Claude Code): `factory/`, `contracts/`, `scripts/`, `data/`, `app/src/data/` (written only by the pipeline), root `package.json`.
- Partner (ChatGPT): `app/` (everything except `app/src/data/`), `golden/`, `laws/`.
- Changing `contracts/` requires telling the other person. Pull before every commit. Commit small and often.

## Demo video (90 s)

1. 0:00 Problem: law becomes software by hand, nobody can prove it is right.
2. 0:10 Factory runs: stations light up.
3. 0:30 Catches: 2 or 3 real mistakes the agents made, the gate that caught each, the fix.
4. 0:55 Scoreboard: single agent vs factory on the golden set.
5. 1:05 Product: application in, cited review letter out.
6. 1:25 Close: "Law in, verified software out. Built for City Hall."
