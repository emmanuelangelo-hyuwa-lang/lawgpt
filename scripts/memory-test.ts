// Checks the reviewer-memory rules on a throwaway store. Usage: npm run memory:test
// Never touches data/memory/reviews.jsonl; uses a temp file and the real law text and field contract.
import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  candidateCase, decide, findApprovedAnswer, lawHash, lawHashOfFile, list, loadRecords, submitAmbiguityAnswer, submitPermitCorrection,
} from "../factory/memory.js";
import { loadFields, readJson } from "../factory/util.js";

const dir = mkdtempSync(join(tmpdir(), "codebook-memory-"));
const file = join(dir, "reviews.jsonl");
const LAW = "laws/v1.txt";
const law = { sourceUrl: readFileSync(LAW, "utf8").split("\n")[0].trim(), version: "v1", hash: lawHashOfFile(LAW) };
const fields = loadFields();
const golden = readJson("golden/cases.json");
const app = (Array.isArray(golden) ? golden : golden.cases)[0].input;
const key = { lawHash: law.hash, citation: "§23.22.170(E)(9)", sourceQuote: "a test quote that only this check uses" };
const base = { law, runId: "run-test", citation: key.citation, sourceQuote: key.sourceQuote, requirementId: "R-99", question: "What counts as customary?" };
let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log(`  ok  ${name}`); };

check("no memory file: lookup is not used and says why", () => {
  const r = findApprovedAnswer(key, loadRecords(file));
  assert.equal(r.status, "not_used");
  assert.match((r as { reason: string }).reason, /no memory file/);
});

const a = submitAmbiguityAnswer({ ...base, reviewer: "planner-A", comment: "test", proposedAnswer: "ANSWER ONE" }, file);
check("a submitted comment is kept but cannot affect a run", () => {
  assert.equal(list({}, file)[0].status, "submitted");
  const r = findApprovedAnswer(key, loadRecords(file));
  assert.equal(r.status, "not_used");
  assert.match((r as { reason: string }).reason, /no approved record/);
});

check("a reviewer cannot approve their own submission", () => {
  assert.throws(() => decide({ action: "approve", ref: a.eventId, reviewer: "planner-A", comment: "self" }, file), /cannot approve their own/);
});

decide({ action: "approve", ref: a.eventId, reviewer: "planner-B", comment: "agreed" }, file);
check("an approved exact-match answer is retrieved, with its event and approval ids", () => {
  const r = findApprovedAnswer(key, loadRecords(file));
  assert.equal(r.status, "used");
  if (r.status === "used") { assert.equal(r.answer, "ANSWER ONE"); assert.deepEqual(r.eventIds, [a.eventId]); assert.equal(r.approvalIds.length, 1); }
});

check("a different source quote does not match", () => {
  assert.equal(findApprovedAnswer({ ...key, sourceQuote: key.sourceQuote + " changed" }, loadRecords(file)).status, "not_used");
});

check("a changed law hash is excluded", () => {
  const r = findApprovedAnswer({ ...key, lawHash: lawHash("amended law text") }, loadRecords(file));
  assert.equal(r.status, "not_used");
  assert.match((r as { reason: string }).reason, /different law text/);
});

const b = submitAmbiguityAnswer({ ...base, reviewer: "planner-C", comment: "a different reading", proposedAnswer: "ANSWER TWO" }, file);
decide({ action: "approve", ref: b.eventId, reviewer: "planner-B", comment: "also agreed" }, file);
check("conflicting active approvals are not auto-resolved", () => {
  const r = findApprovedAnswer(key, loadRecords(file));
  assert.equal(r.status, "not_used");
  assert.match((r as { reason: string }).reason, /disagree/);
  assert.equal(r.eventIds.length, 2);
});

decide({ action: "supersede", ref: a.eventId, reviewer: "planner-B", comment: "B replaces A", replacedBy: b.eventId }, file);
check("a superseded answer is excluded; the remaining approval is used", () => {
  const r = findApprovedAnswer(key, loadRecords(file));
  assert.equal(r.status, "used");
  if (r.status === "used") { assert.equal(r.answer, "ANSWER TWO"); assert.deepEqual(r.eventIds, [b.eventId]); }
  assert.equal(list({ status: "superseded" }, file)[0].submission.eventId, a.eventId);
});

check("invalid transitions are refused (approve a superseded record, reject an approved one)", () => {
  assert.throws(() => decide({ action: "approve", ref: a.eventId, reviewer: "planner-D", comment: "x" }, file), /while it is superseded/);
  assert.throws(() => decide({ action: "reject", ref: b.eventId, reviewer: "planner-D", comment: "x" }, file), /while it is approved/);
});

check("a permit correction with an unknown field (e.g. an applicant name) is rejected", () => {
  assert.throws(() => submitPermitCorrection({
    ...base, reviewer: "planner-A", comment: "x", application: { ...app, applicantName: "Jane" },
    original: { decision: "approved", citations: [] }, expected: { decision: "corrections_needed", citations: ["§23.22.170(E)(9)"] },
  }, fields, file), /applicantName/);
});

const c = submitPermitCorrection({
  ...base, reviewer: "planner-A", comment: "test correction", application: app,
  original: { decision: "approved", citations: [] }, expected: { decision: "corrections_needed", citations: ["§23.22.170(E)(9)"] },
}, fields, file);
check("a permit correction only becomes a candidate case after approval, and never touches golden/", () => {
  const before = readFileSync("golden/cases.json", "utf8");
  assert.throws(() => candidateCase(c.eventId, file), /is submitted/);
  decide({ action: "approve", ref: c.eventId, reviewer: "planner-B", comment: "ok" }, file);
  const cand = candidateCase(c.eventId, file);
  assert.equal(cand.id, `CANDIDATE-${c.eventId.slice(0, 8)}`);
  assert.deepEqual(cand.expected, c.expected);
  assert.equal(readFileSync("golden/cases.json", "utf8"), before);
});

check("a permit correction is never used as an ambiguity answer", () => {
  // c shares the clause key with a and b; lookup must still only consider ambiguity answers.
  const r = findApprovedAnswer(key, loadRecords(file));
  assert.equal(r.status, "used");
  if (r.status === "used") assert.deepEqual(r.eventIds, [b.eventId]);
});

appendFileSync(file, "{not json\n");
check("a malformed line is reported with its line number and disables reuse", () => {
  const m = loadRecords(file);
  assert.equal(m.errors.length, 1);
  assert.equal(m.errors[0].line, readFileSync(file, "utf8").trim().split("\n").length);
  const r = findApprovedAnswer(key, m);
  assert.equal(r.status, "not_used");
  assert.match((r as { reason: string }).reason, /malformed lines: \d+/);
});

console.log(`\n${passed} checks passed (store: ${file})`);
