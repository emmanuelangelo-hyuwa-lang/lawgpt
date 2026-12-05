# Experiment: factory vs single agent on a smaller model (gpt-5.4-mini)

Same law, same 28 golden cases, same model for both sides.

| | Passed |
|---|---|
| Single agent | 27 / 28 |
| Factory | 23 / 28 |

Result: the factory did NOT beat the single agent on this model.

What happened (real run, nothing staged):
- The extractor produced 34 requirements (vs 57 on gpt-6.1-sol) and no exception requirements.
- It also wrote R-24 (§23.22.170(F)(1), cottage food registration) without the applicability condition, so the logic said every application must be Class A or B.
- The test writer derived tests from that same wrong logic, and the repair agent then bent correct code to match the wrong test. 5 golden cases failed on it.
- Factory gates caught: contradictory tests from the test writer (rejected and regenerated), one repair. They could NOT catch a wrong requirement: tests and code both inherit the requirement, so an extraction error passes every gate. Only the human-written golden set caught it.

Takeaway: the extractor is the single point of failure; a human review of the requirements, or an independent requirement auditor, is the missing gate.

## Update after adding the independent requirement review (station 2 gate)
- gpt-5.4-mini: single agent 24/28, factory 20/28 on Yang's corrected cases. The reviewer corrected 6 requirements but missed R-24, the one that broke 5 cases. The reviewer was the same weak model.
- gpt-6.1-sol: single agent 27/28, factory 27/28, different misses. The reviewer corrected 13 requirements (one of those corrections, on §(E)(3), made G-16 fail while fixing G-17).
