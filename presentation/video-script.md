# Codebook in 90 seconds

Record the local production app at 1920×1080. Start on Results with the shipped run. Use ordinary page navigation and the three named applications. The quoted overlays are optional captions for the recording.

| Time | Screen and action | Voice-over | On-screen text |
| --- | --- | --- | --- |
| 00:00–00:09 | Hold on Results with the comparison table and staff-answer finding visible. | “A proof assistant lets a mathematician check someone else’s work. Can a city planner check why software sent a permit back?” | “What triggered this decision?” |
| 00:09–00:21 | Select **Review a permit**, choose **Pool chemical storage**, then **Review application**. Hold on the draft issue and its citation. | “This Alhambra applicant reports more hazardous material than a household ordinarily keeps. The draft requests a correction and cites the ordinance.” | “Draft decision · §23.22.170(E)(8)” |
| 00:21–00:32 | Open **Staff must verify**, pause, close it, then click **Trace R-30**. | “Fourteen requirements still need staff judgment. For an automated issue, one click opens the exact words, the interpretation and the rule.” | “14 checks stay with staff” |
| 00:32–00:44 | On Law and code, show the highlighted source and the staff answer. Scroll to the two tests. | “What counts as ‘customarily found’? The factory flagged that phrase. One human answer changed the earlier factory’s score from nineteen to twenty-seven of twenty-eight.” | “8 cases improved · 0 regressed · p = 0.008” |
| 00:44–00:56 | Open **Factory & catches**, select **Inspect corrections**, expand **K-001**. Hold on the before and after. | “A separate reviewer caught another mistake. The first reading banned all outside activity. The ordinance allows certain garage craft work. Here’s the actual correction, before any code was generated.” | “K-001 · Garage exception” |
| 00:56–01:08 | Select **Results**. Hold on the strict-score table, caveat and tests-passing count. | “The shipped run passed 197 generated tests. Against a single agent, neither model showed a significant accuracy gain. We studied these cases to improve v3, so we need fresh ones.” | “Same applications on both models” |
| 01:08–01:20 | Return to **Review a permit**, choose **Cottage food, two employees**, then **Review application**. Show the two issues and open **This review is wrong**. | “Here’s a defect the score misses. Two rules report the same employee limit. A planner can record that correction with the original draft, the law version and the reason.” | “R-43 and R-44 cite the same clause” |
| 01:20–01:30 | Show the correction form. Click **Staff feedback** in navigation. An empty queue is a valid ending. | “A second reviewer decides each submission. An approved correction becomes a candidate test. Staff keep the final decision and a record they can inspect.” | “Codebook · Home occupation permit review” |

The recording needs no seeded feedback or simulated approval. If a real reviewer submits the duplicate-issue observation during the demo, show the returned receipt and the pending record. A different person can decide it later. The script describes tests and traceability, and claims no formal proof of legal correctness.

The paired comparison, catch and original outputs are available in the [comparison](../data/latest/comparison.json), [catch log](../data/latest/catches.json), [R-43](../data/latest/rules/r43.ts) and [R-44](../data/latest/rules/r44.ts).
