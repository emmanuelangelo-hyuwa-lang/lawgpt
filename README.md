# Codebook

**AI agents make mistakes when they turn laws into code. Codebook is a software factory that catches them, so a city can trust the software it ships.**

Built at c0mpiled-15 SanFransokyo #3 (Dec 5 2026) for the YC RFS **AI for City Hall**.

- **The factory**: city ordinance in, verified permit-review software out. 8 stations, independent agents (the test writer never sees the code, the code generator never sees the tests), deterministic gates, and a **catch log** of every mistake the agents made.
- **The product**: a permit review copilot. An application goes in, and a review letter comes out, with every issue citing the exact clause.
- **The proof**: single agent vs factory on a hand-verified golden test set.

Full spec: [docs/SPEC.md](docs/SPEC.md)

## Run
```
cp .env.example .env   # add your key + model
npm install
npm run factory -- --law laws/v1.txt
npm run baseline && npm run score
npm run sync
cd app && npm install && npm run dev
```

## How it works

Law text goes in; a tested, traced permit-review function comes out. Each station checks the one before it, and every time a gate blocks something it is written to the **catch log** (`catches.json`).

| # | Station | LLM? | What its gate checks |
|---|---|---|---|
| 1 | Clause Parser | no | every line of the law belongs to exactly one clause |
| 2 | Requirement Extractor | yes | fields/quotes/logic validated; every operative clause has a requirement; **an independent reviewer re-checks each requirement's logic** against the clause |
| 3 | Ambiguity Gate | yes + human | every undefined term is answered by a human (`laws/answers.json`) or recorded as a default assumption |
| 4 | Test Writer | yes, never sees code | at least 1 test per requirement, boundary tests at every numeric limit, no self-contradicting tests |
| 5 | Code Generator | yes, never sees tests | each rule compiles and carries `// @implements R-NN` |
| 6 | Test Runner + Repair | runner: no | all tests pass; failing rules get up to 3 repair rounds; a fix that breaks a passing test is reverted |
| 7 | Trace Auditor | no | every requirement has code and tests; no orphan code; every operative clause is covered |
| 8 | Publish | no | only runs if 6 and 7 are green |

Independence: the test writer never sees code and the code generator never sees tests. Pass/fail is decided by code (the runner, regex/AST trace), not by an LLM judging an LLM. The review letter is built deterministically from rule results.

**Run it**
```
cp .env.example .env        # add OPENAI_API_KEY and MODEL
npm install
npm run factory -- --law laws/v1.txt --city "Alhambra, CA" --title "Alhambra Municipal Code §23.22.170 Home Occupations"
npm run baseline && npm run score
npm run compare             # all 7 approaches, exact McNemar p-values, Wilson 95% CIs -> comparison.json
cd app && npm install && npm run dev
```
Every model response is cached in `.cache/`, so reruns are instant and free.

**Where outputs live:** `data/runs/<id>/` per run; the latest published run is in `data/latest/` and copied to `app/src/data/latest/` for the UI. Files: `clauses.json`, `requirements.json`, `tests.json`, `test-results.json`, `trace.json`, `catches.json`, `scoreboard.json`, `code.json`, `rules/` (the generated code).

**Latest run** (law: Alhambra, CA Municipal Code §23.22.170, model `gpt-6.1-sol`, factory v3): 43 clauses, 57 requirements, 197 tests (197 passing), 100% of operative clauses traced to code and tests, 11 requirement corrections by the independent reviewer, 17 ambiguities surfaced (1 answered by staff).

**Scoreboard** on 28 human-written golden cases (`npm run compare`, exact McNemar tests):

| | gpt-6.1-sol | gpt-5.4-mini |
|---|---|---|
| Single agent | 27/28 (strict 27) | 24/28 (strict 24) |
| Factory v2 | 27/28 (strict 26) | 20/28 (strict 7) |
| Factory v3 | **28/28 (strict 28)** | **25/28 (strict 25)** |

Strict scoring also fails a case if any unrelated issue is raised. Factory v3 vs the single agent is **not** a significant difference on either model (p = 1.00): the factory does not make the model more accurate. What it adds is traceability, flagged ambiguities, and a record precise enough to find and fix its own mistakes: v2 → v3 on the small model fixed 18 cases and broke none (p < 0.001), and one staff answer to a flagged ambiguity moved v1 from 19/28 to 27/28 (p = 0.008). What changed in v3 and why: `docs/factory-v3-fixes.md`. **Caveat:** the v3 fixes were found by studying golden failures, so the 28 cases are no longer a held-out test for v3; new cases from someone who has not seen them are needed for a fair number.

**Reviewer memory** (`data/memory/README.md`): staff answers to flagged ambiguities and corrections to permit reviews are recorded as append-only events. A record affects nothing until a second reviewer approves it; station 3 then reuses an approved answer only for the exact same law text, clause and quote, and logs it in `memory-applied.json`. An approved permit correction becomes a candidate regression case for a person to accept, never an automatic rule change. `npm run memory`, `npm run memory:test`. Not yet connected to the review page.

**Known gaps.** 14 requirements cannot fail on any application (they point to another law, or the form has no field for them); `review()` lists them under "Staff must verify" and never counts them as met. 16 of 17 ambiguities still use a conservative default until staff answer them. Signed reviews are saved in the browser only (no case system yet). On the small model, v3 still misses 3 cases (it never checks §(E)(1), and its reviewer made one wrong correction to §(E)(2)).

## What the factory caught

28 real catches in the latest run (nothing staged; each one is in `data/latest/catches.json` with evidence and before/after):

- **17 undefined terms flagged** instead of guessed (e.g. "customary", "objectionable", "similar repair services"). One was answered by a human (R-30), and that answer rewrote the requirement to `!storesHazardousMaterials`; the rest use recorded default assumptions.
- **11 requirements corrected by the independent reviewer.** The extractor mis-stated the logic of a clause; a second agent caught it (logic before → after):
  - §23.22.170(E)(2): `!activitiesOutsideUnit` → `!activitiesOutsideUnit || outsideActivityIsCraftOrLimitedStorage`
  - §23.22.170(E)(3): `roomsUsed <= 1` → `(roomsUsed <= 1 || (activitiesOutsideUnit && outsideActivityIsCraftOrLimitedStorage)) && (…`
  - §23.22.170(E)(3): `floorAreaSqFt <= 100` → `roomsUsed <= 1 && floorAreaSqFt <= 100 && floorAreaPercentOfFloor <= 25 && (!activitiesOut…`
  - §23.22.170(E)(3): `floorAreaPercentOfFloor <= 25` → `roomsUsed <= 1 && floorAreaPercentOfFloor <= 25 && floorAreaSqFt <= 100 && (!activitiesOut…`
  - §23.22.170(E)(5): `nonResidentWorkers == 0 && cottageFoodFteEmployees == 0` → `useCategory == 'cottage_food' || nonResidentWorkers == 0`
  - §23.22.170(E)(5): `useCategory == 'cottage_food' && nonResidentWorkers == 0 && cottageFoodFteEmployees <= 1` → `useCategory == 'cottage_food'`
  - §23.22.170(E)(7): `!productSalesOrDisplayOnSite` → `!productSalesOrDisplayOnSite || useCategory == 'cottage_food'`
  - §23.22.170(E)(12): `!usesNonHouseholdEquipment` → `!usesNonHouseholdEquipment || useCategory == 'cottage_food'`
  - §23.22.170(F)(3): `useCategory != 'cottage_food' || nonResidentWorkers == 0` → `useCategory != 'cottage_food' || cottageFoodFteEmployees <= 1`
  - §23.22.170(G)(1)(b): `useCategory != 'eating_or_drinking_establishment' && useCategory != 'microenterprise_home_…` → `useCategory != 'eating_or_drinking_establishment'`
  - §23.22.170(G)(1)(c): `useCategory != 'hotel_or_motel' && useCategory != 'short_term_rental'` → `useCategory != 'hotel_or_motel'`

Honest limits: tests and code both inherit the requirement, so a wrong requirement passes every gate unless the reviewer or a human catches it. The human-written golden set is the final check. In v2 one reviewer correction on §23.22.170(E)(3) fixed one golden case and broke another (G-16); v3 fixed that by showing the reviewer every exception in the law.
