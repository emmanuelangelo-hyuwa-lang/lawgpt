# Factory v3: what was wrong in v2 and how it was fixed

Found by Yang's review (GPT), by checking the shipped run by hand, and by strict scoring. Every fix is in the factory itself, then both models were re-run. No generated code was edited by hand.

| Problem in v2 | Root cause | Fix (file) |
|---|---|---|
| G-16 (craft assembly in a garage, allowed by §(E)(2)) was rejected under §(E)(3) | The reviewer added "no activity outside the unit" to the (E)(3) floor-area rules without knowing the (E)(2) garage exception existed. It only saw the clause it was reviewing. | The reviewer sees every exception in the law and a rule that a condition another clause expressly permits must still let that application pass (`factory/stations/02-extract.ts`, `factory/prompts/review-req.md`) |
| R-04 (microenterprise kitchen exemption) had logic `false`, so it could never apply | The reviewer saw only the first clause a requirement cites (the parent "Exemptions" heading), judged the quote unsupported and "corrected" it to a placeholder | The reviewer sees every cited clause with its parents; a correction to a bare `true`/`false` is rejected (`02-extract.ts`) |
| R-30's record said `true` while its code checked `storesHazardousMaterials`; it had a single test that could not fail | Station 3 stored the staff answer next to the requirement but never changed its logic | A staff answer now rewrites the requirement's logic, so record, tests and code agree (`factory/stations/03-ambiguity.ts`, `factory/prompts/apply-answer.md`) |
| The staff answer did not apply on the smaller model's run | Answers were keyed by requirement id (`R-30`), and ids are renumbered on every extraction | Answers are keyed by citation and a keyword, e.g. `"§23.22.170(E)(8) \| hazardous"` (`03-ambiguity.ts`, `laws/answers.json`) |
| 16 requirements with logic `true` were silently counted as met | Nothing in the application can fail them (they point to another law, or the form has no field for them) | `review()` returns them as `verify` and the letter lists them for staff; they are never counted as met (`factory/template.ts`) |
| Cottage-food cases reported one violation under two clauses | The reviewer copied the §(F)(3) employee limit into the §(E)(5) exception | Reviewer rule: an exception that defers to another clause does not re-check that clause's limits (`review-req.md`) |
| Small model: R-24 (cottage-food registration) failed every applicant | The extractor dropped "applies only to cottage food operations" and the small reviewer did not notice | A deterministic applicability check asks the reviewer about scope when a clause names a category the logic never tests (`02-extract.ts`) |
| A reviewer "correction" of `x || true` made a rule always pass (small model) | No check for tautologies | Corrections containing `|| true` / `&& false` are rejected (`02-extract.ts`) |
| The reviewer copied the (C) exemptions into every base rule, inflating the catch log (21 "corrections", most redundant) | It was shown exceptions that already waive the rule | It is shown only exceptions that do not already waive the rule being reviewed: 11 real corrections remain (`02-extract.ts`) |
| Codegen logged "fixed on retry" before checking the fix compiled, and had one fix round | Logging order | Up to 2 fix rounds; a catch is logged only when the file compiles (`factory/stations/05-codegen.ts`) |
| The comparison accepted extra, unrelated citations; pooled 56 pairs looked independent; it needed gitignored run folders | Scoring and reporting choices | Strict scoring added; pooled row relabelled; committed snapshots used as fallback (`scripts/compare.ts`) |

## Results (28 golden cases, strict scoring)

| | gpt-6.1-sol | gpt-5.4-mini |
|---|---|---|
| Single agent | 27 | 24 |
| Factory v2 | 26 | 7 |
| Factory v3 | 28 | 25 |

v3 vs v2: +2 on the strong model (p = 0.50), +18 on the small model with 0 broken (p < 0.001). v3 vs single agent: p = 1.00 on both models.

Small model, v3 still wrong: G-13 and G-27 (it never checks §(E)(1)), G-17 (its reviewer wrongly narrowed §(E)(2) to `useCategory != 'general' || …`, and it misses §(E)(3)).

## A caveat on the numbers

The v3 fixes were found by looking at golden-case failures (G-16, G-23, G-28). The rules added are general (exceptions, cross-references, scope), but the 28 golden cases are no longer a held-out test for v3. A fair measure of v3 needs new cases written by someone who has not seen these failures.
