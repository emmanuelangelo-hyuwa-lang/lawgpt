# Reviewer memory

An append-only record of what city staff said about Codebook's output. Store: `data/memory/reviews.jsonl` (gitignored; never commit staff comments). Code: `factory/memory.ts`. CLI: `npm run memory`. Checks: `npm run memory:test`.

## What it records

| Event | What staff say | What it can do |
|---|---|---|
| `ambiguity_answer` | An answer to a term the law never defines (a station 3 flag) | Once approved, station 3 can reuse it on a later run of the **same law text** |
| `permit_correction` | "This review was wrong": the application, what the copilot said, and the expected decision and citations | Once approved, prints a **candidate** regression case. It never edits rules or `golden/` |
| `decision` | approve / reject / supersede a submission | Changes the submission's state |

Every event carries a UUID, UTC time, reviewer label (a role or initials, never an applicant's name), the raw comment, the law's source URL, version and **sha256 of the law text**, the run id, clause citation and exact source quote. The requirement id (`R-xx`) is kept for provenance only: ids are renumbered on every extraction.

## Rules

- **Nothing is edited or deleted.** Approvals and supersessions are new events that point at the original.
- **States:** submitted → approved or rejected; approved → superseded. Other transitions are refused.
- **A submission does nothing on its own.** Only an approval by a *different* reviewer makes it active.
- **Reuse needs an exact match** on law hash + citation + source quote. If the law text changes, old answers are excluded.
- **Disagreeing approvals are not resolved by recency.** Station 3 ignores both and reports it; a person supersedes one.
- **`laws/answers.json` always wins** over memory.
- **If the store is missing or has a malformed line, the factory behaves exactly as before** and says why. Malformed lines are reported by line number.
- **The law and the published rules stay authoritative.** Memory never counts as a catch and never changes a score.

## Audit

When the store exists, each factory run writes `memory-applied.json` in its run folder: which approved events were applied to which requirement, and why any matching record was not used.

## CLI

```bash
npm run memory -- submit input.json            # {"type":"ambiguity_answer","reviewer":"planner-A","comment":"...","requirementId":"R-11","proposedAnswer":"..."}
npm run memory -- approve <id> --reviewer planner-B --comment "agreed"
npm run memory -- reject <id> --reviewer planner-B --comment "why"
npm run memory -- supersede <id> --reviewer planner-B --comment "why" --by <newer id>
npm run memory -- list --status approved --law laws/v1.txt
npm run memory -- candidate <id>               # approved permit correction -> candidate golden case (stdout only)
npm run memory -- check
```

`submit` fills the law identity from `laws/v1.txt` (or `--law`), the run id from `data/latest`, and the citation, source quote and question from `data/latest/requirements.json` when you give a `requirementId`. For a permit correction give `citation`, `application` (all fields in `contracts/fields.json`, nothing else) and `expected`; `original` is computed by running the published `review()` on the application.

## For an app server action (partner)

```ts
// from app/src/app/review/actions.ts the path is "../../../../factory/memory" (Next may need the folder allowed via
// experimental.externalDir or a copy step; not tested from the app yet)
import { submitAmbiguityAnswer, submitPermitCorrection, decide, list, candidateCase, lawHashOfFile } from "<repo>/factory/memory";
import { loadFields } from "<repo>/factory/util";

submitPermitCorrection({
  reviewer, comment,                              // strings
  law: { sourceUrl, version, hash },              // hash = lawHashOfFile("laws/v1.txt")
  runId, citation, sourceQuote, requirementId,    // from the run the reviewer was looking at; requirementId may be null
  application,                                    // the validated application
  original: { decision, citations },              // what review() returned
  expected: { decision, citations },              // what staff say it should be
}, loadFields(), file?)                           // -> the stored event; status starts as "submitted"
decide({ action: "approve" | "reject" | "supersede", ref, reviewer, comment, replacedBy? }, file?)
list({ status?, citation?, lawHash?, type? }, file?) // -> [{ submission, status, decisions, replacedBy }]
```

Pass `file` as an absolute path to `data/memory/reviews.jsonl` (Next.js runs from `app/`), or set `CODEBOOK_MEMORY`. Show the saved record back to the reviewer, with its law version and status. A local JSONL file suits a single-machine demo; a deployed multi-user service needs shared durable storage and access control.

## Not built yet

Grouping repeated approved corrections into proposed requirement edits, and measuring a re-run against the old rules on the same cases. Today a permit correction stops at a candidate case for a person to accept.
