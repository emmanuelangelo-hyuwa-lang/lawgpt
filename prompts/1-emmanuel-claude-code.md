# Prompt for Emmanuel's Claude Code (factory / backend)

Paste these into Claude Code in order. Wait for each to finish and check it works before sending the next one.

---

## Prompt 1 (16:00): read context, build the skeleton

You are building the backend "factory" for a hackathon project called Codebook. Hard deadline: feature freeze 19:00 JST today.

First read `CLAUDE.md`, `docs/SPEC.md`, `contracts/types.ts` and `contracts/fields.json` fully. They are the source of truth. You own `factory/`, `scripts/`, `data/`, `app/src/data/` and the root `package.json`. Never touch anything else in `app/`, and never touch `golden/` or `laws/` (except reading them).

Set up:
1. Root `package.json` with type module, deps: `openai`, `zod`, `dotenv`, `tsx`, `typescript`. Scripts: `factory` (tsx factory/run.ts), `baseline` (tsx scripts/baseline.ts), `score` (tsx scripts/score.ts), `sync` (tsx scripts/sync.ts).
2. `factory/llm.ts`: one helper `callJSON<T>(schema, system, user, opts)` using the OpenAI SDK. Read `OPENAI_API_KEY`, `MODEL` and optional `OPENAI_BASE_URL` from `.env`. Ask for JSON output, validate with Zod, retry up to 2 times on invalid JSON, and when a retry happens, append a catch of type `schema_retry` via the catch logger. Cache every response on disk in `.cache/` keyed by a sha256 of (model + system + user), so reruns are free and instant.
3. `factory/catches.ts`: `logCatch(partial)` appends to `data/runs/<runId>/catches.json` with an auto id K-001, K-002... and an ISO timestamp.
4. `factory/run.ts`: orchestrator. Create a run id, run stations in order, write `summary.json` after every station (status, counts, ms), stop on a failed gate. CLI: `npm run factory -- --law laws/v1.txt`.
5. Station 1 `factory/stations/01-parse.ts` (no LLM): split the law into a clause tree using section numbering ((A), (1), (a) style and numbered sections). Line 1 of the law file is the source URL, skip it. Gate: every non-empty line is in exactly one clause. Mark titles and purpose statements as `operative: false` with a simple heuristic.

If the API rejects a parameter (e.g. max_tokens or temperature), adapt `llm.ts` to what the model accepts; do not change the model.

Run it on `laws/v1.txt` (if the real law isn't there yet, create `laws/sample.txt` with obviously fake demo text and use that). Show me `clauses.json`.

---

## Prompt 2 (16:30): LLM stations 2 to 5

Now build stations 2 to 5 in `factory/stations/`. Put prompts in `factory/prompts/*.md`.

- **02-extract**: input clauses + `contracts/fields.json`. Output `Requirement[]`. Each requirement is atomic and testable, cites its clause, includes the exact `sourceQuote`, uses ONLY field names from `fields.json`, and gives `logic` as a simple expression over those fields. Exceptions are `kind: "exception"` with `overrides` listing the requirement ids they waive. Flag any term the law doesn't define (`ambiguity.flagged`). Gate: every operative clause has at least 1 requirement. If not, log a catch `uncovered_clause` and re-ask for just the missing clauses (max 2 tries).
- **03-ambiguity**: for flagged requirements, read answers from `laws/answers.json` (`{ "R-03": "answer text" }`). If an answer exists, set the resolution with `resolvedBy: "human"`. Otherwise ask the LLM for the most conservative reading and set `resolvedBy: "default-assumption"`. Log one catch `ambiguity_flagged` per flag with the question in `evidence`.
- **04-tests**: the input is the requirements ONLY (never code). For each requirement, write positive, negative, boundary (just inside, at, just outside every numeric limit) and exception tests. Each `input` only needs that requirement's fields. Gate: at least 1 test per requirement and a boundary test for every threshold.
- **05-codegen**: the input is ONE requirement at a time plus `fields.json` (never tests). Output a TypeScript file `rules/rNN.ts` that exports one pure function `rNN(app: Application): RuleResult`, with the comment `// @implements R-NN` above it, and `applies: false` when the requirement doesn't apply. Then the FACTORY (not the LLM) writes `rules/index.ts` from a template: it imports every rule, runs them all, waives failures of requirements overridden by an applying exception, decides `approved` or `corrections_needed`, and builds the review letter text exactly like the example in SPEC.md. Also write `rules/types.ts` (Application and RuleResult types, copy the shape in `fixtures/latest/rules/types.ts`) and `code.json` (file + content) for the UI. Look at `fixtures/latest/` for the exact expected output shapes.

Run stations 1 to 5 on the law and show me the requirement count, test count and any catches so far.

---

## Prompt 3 (17:00): run, repair, trace, publish

- **06-run-and-repair** (runner has no LLM): load each test, import the rule with tsx (dynamic import), run it with the test input filled in with neutral defaults for missing fields, and compare `pass` to `expectedPass`. Write `test-results.json`. For each failing requirement, run a repair loop of max 3 rounds: give the LLM the requirement, the current code and ONLY the failing test cases. Tell it to fix the code, not the test, or reply `{"disputeTest": true, "why": ...}` if the test itself looks wrong. Log `test_failure_repaired` with before/after code and the failing test in evidence, or `test_disputed`. If it compiles badly, log `compile_error_repaired`. After any repair, rerun ALL tests. If a test that previously passed now fails, log `regression_blocked` and revert that repair.
- **07-trace** (no LLM): regex the `@implements` tags in `rules/*.ts`. Build `trace.json` per the contract. Orphan code (a rule file whose requirement doesn't exist, or a function with no tag) means log `orphan_code_removed` and delete it. A requirement with no code or no test, or an operative clause with no requirement, fails the gate. Compute `clauseCoverage` = covered operative clauses / operative clauses.
- **08-publish**: only if 6 and 7 are green. Copy the run folder to `data/latest/` and `app/src/data/latest/`.
- `scripts/sync.ts`: copy `data/latest` (or `fixtures/latest` if no run exists yet) into `app/src/data/latest`.

Run the full factory end to end and show me the summary and the catch log. Real catches only. Do not fake anything.

---

## Prompt 4 (17:45): baseline + scoreboard

- `scripts/baseline.ts`: the single-agent baseline. ONE LLM call with the same model: give it the full law text plus `contracts/fields.json`, and ask for one TypeScript file exporting `review(app)` that returns `{ decision: "approved" | "corrections_needed", citations: string[] }`. Save it to `data/baseline/review.ts`. No tests, no repair, no checks. That's the point.
- `scripts/score.ts`: load `golden/cases.json` (written by a human, don't edit it). Run every case through `data/baseline/review.ts` and through `data/latest/rules/index.ts`. A case passes if the decision matches AND every expected citation is raised. Write `scoreboard.json` to `data/latest/` and `app/src/data/latest/` with failures (caseId, expected, got, plain-language note).

Normalize citations in `score.ts` (lowercase, strip spaces, compare on the clause path). Give BOTH the baseline and the factory the same list of valid citation strings from `clauses.json`, so a format mismatch is never what makes one lose.

Run both and show me the scoreboard.

---

## Prompt 5 (18:30): polish for demo

- Make one clean full run: delete `data/runs/*`, run the factory, then the baseline, then score. Everything comes from cache, so it should be fast.
- Print a short report: totals, every catch summary, the scoreboard.
- Write the README "How it works" section: the station table, how to run, where outputs live, and a short "What the factory caught" list generated from `catches.json`.
- Commit and push.
