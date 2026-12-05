# Technical judge questions

**1. Does Codebook prove the ordinance was implemented correctly?**  
Lean checks a formal statement under its axioms, while Codebook checks selected applications and source links. Staff still have to judge whether an extracted requirement captures what the ordinance means. [Lean verification](https://math.mit.edu/~drew/grh/) · [Factory design](../docs/SPEC.md)

**2. Did the factory outperform the single agent?**  
Strict scores were 28 versus 27 on the larger model and 25 versus 24 on the smaller model, each out of 28. The two-sided exact McNemar p-value was 1.00 for each pairing, so these data do not establish an accuracy advantage or statistical equivalence. [Comparison](../data/latest/comparison.json)

**3. Were these cases held out?**  
Yang wrote and checked the original applications against the ordinance, and the factory stations do not read them. The team later examined failures to improve v3, so its score on these cases measures regression performance. [v3 development record](../docs/factory-v3-fixes.md) · [Fresh evaluation protocol](../docs/HELD_OUT_CASES.md)

**4. What does strict scoring actually catch?**  
Lenient scoring requires the expected decision and all expected citations, accepting more specific subclauses. Strict scoring also rejects unrelated citations, but it does not penalize two issues that cite the same clause. [Scoring implementation](../scripts/compare.ts) · [Two generated checks for the same limit](../data/latest/rules/r44.ts)

**5. Could the tests and the code agree on a bad reading?**  
Both agents receive the same requirement, so a scope error can affect both outputs even with separate prompts. The smaller model’s R-24 originally applied cottage-food registration to unrelated applications, which the human cases exposed. [Small-model experiment](../docs/experiment-small-model.md)

**6. Who made the R-30 interpretation, and how much did it change?**  
The project records a human answer mapping the ambiguous wording to the application’s hazardous-materials field. On the larger model the earlier factory passed 19 cases without staff answers and 27 with that answer, with eight improved cases and zero moving the other way under lenient scoring. [Recorded answer](../laws/answers.json) · [Paired results](../data/latest/comparison.json)

**7. What does complete trace coverage mean?**  
All 32 operative clauses in the shipped run have a trace to a requirement, tests and code. A trace shows where an interpretation was implemented, while its legal adequacy still needs review. [Trace](../data/latest/trace.json) · [Requirements](../data/latest/requirements.json)

**8. Can staff safely sign off on an approved draft?**  
The draft flags 14 checks the available fields cannot settle, and the interface records which ones the reviewer checked. Sign-off stays in the browser and the reviewer may record an override with a reason. [Published combiner](../app/src/data/latest/rules/index.ts) · [Sign-off form](../app/src/app/review/review-form.tsx)

**9. Can one reviewer teach the system a bad rule?**  
An approved ambiguity answer is eligible for a later run only when the law hash, citation and source quote match, and configured staff answers take precedence. The demo distinguishes reviewers by labels, so a deployment needs authenticated identities to enforce a genuine second-person review. [Memory implementation](../factory/memory.ts) · [Ambiguity gate](../factory/stations/03-ambiguity.ts)

**10. What happens when staff disagree, or when the law changes?**  
Conflicting approved answers for the same source leave the interpretation unresolved until a person supersedes a record. A change to the law hash excludes old answers, and the run records which memory events it applied. [Retrieval and state checks](../scripts/memory-test.ts) · [Run integration](../factory/stations/03-ambiguity.ts)

**11. Does a permit correction improve the published score automatically?**  
Approval makes the correction available as a candidate regression case for a person to evaluate. The published rules and golden set change only through separate human and factory steps. [Memory policy](../data/memory/README.md) · [Candidate output](../factory/memory.ts)

**12. What would you verify before a city pilot?**  
We would ask planners to label fresh cases blind and compare the frozen checkers on those decisions and citations. Before handling live cases, the department would also need authenticated reviewers, durable shared records and integration with its case system. [Evaluation protocol](../docs/HELD_OUT_CASES.md) · [Storage limits](../data/memory/README.md)
