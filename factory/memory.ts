// Reviewer memory: an append-only, auditable record of what city staff said about the factory's output.
//
// Two kinds of feedback are recorded:
//   - ambiguity_answer:   a staff answer to a term the law never defines (station 3's flags)
//   - permit_correction:  a staff correction to a permit review (decision and/or citations were wrong)
//
// Rules (see data/memory/README.md):
//   - Every line in the store is an immutable event. Nothing is edited or deleted.
//   - A submission does nothing on its own. Only an approval by a different reviewer makes it active.
//   - An approved answer can later be superseded; superseded and rejected records stay for audit but are never used.
//   - Reuse in the factory needs an exact match on law hash + citation + source quote. Requirement ids are provenance only,
//     because they are renumbered on every extraction.
//   - Two active approvals that disagree are reported for a human to resolve; recency never decides.
//   - The law and the published rule set stay authoritative: a permit correction only produces a *candidate* regression case.
import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { z } from "zod";

export const DEFAULT_MEMORY_FILE = join("data", "memory", "reviews.jsonl");
export const memoryFile = () => process.env.CODEBOOK_MEMORY ?? DEFAULT_MEMORY_FILE;

/** Stable fingerprint of the exact law text the factory read (sha256 of the file bytes). */
export const lawHash = (lawText: string) => "sha256:" + createHash("sha256").update(lawText, "utf8").digest("hex");
export const lawHashOfFile = (path: string) => lawHash(readFileSync(path, "utf8"));

/** Whitespace is the only thing normalised when comparing citations and source quotes. */
const ws = (s: string) => s.replace(/\s+/g, " ").trim();

// ---------- schema ----------

const Law = z.object({ sourceUrl: z.string().min(1), version: z.string().min(1), hash: z.string().regex(/^sha256:[0-9a-f]{64}$/) });
const Decision = z.enum(["approved", "corrections_needed"]);
const Citation = z.string().regex(/^§/, "citations start with §");
const Reviewer = z.string().min(1).max(80); // a role or initials, never an applicant's name

const Base = z.object({
  eventId: z.string().uuid(),
  at: z.string().datetime(),
  reviewer: Reviewer,
  comment: z.string().min(1).max(4000),
});

const Subject = Base.extend({
  law: Law,
  runId: z.string().min(1),
  citation: Citation,
  sourceQuote: z.string().min(1),
  requirementId: z.string().nullable(),
});

export const AmbiguityAnswer = Subject.extend({
  type: z.literal("ambiguity_answer"),
  question: z.string().nullable(),
  proposedAnswer: z.string().min(1).max(4000),
});

export const PermitCorrection = Subject.extend({
  type: z.literal("permit_correction"),
  application: z.record(z.union([z.string(), z.number(), z.boolean()])),
  original: z.object({ decision: Decision, citations: z.array(Citation) }),
  expected: z.object({ decision: Decision, citations: z.array(Citation) }),
});

export const ReviewDecision = Base.extend({
  type: z.literal("decision"),
  action: z.enum(["approve", "reject", "supersede"]),
  ref: z.string().uuid(), // the submission this decides on
  replacedBy: z.string().uuid().nullable(), // for supersede: the newer submission, if any
});

export const MemoryEvent = z.discriminatedUnion("type", [AmbiguityAnswer, PermitCorrection, ReviewDecision]);
export type AmbiguityAnswer = z.infer<typeof AmbiguityAnswer>;
export type PermitCorrection = z.infer<typeof PermitCorrection>;
export type ReviewDecision = z.infer<typeof ReviewDecision>;
export type MemoryEvent = z.infer<typeof MemoryEvent>;
export type Submission = AmbiguityAnswer | PermitCorrection;
export type Status = "submitted" | "approved" | "rejected" | "superseded";

// ---------- application validation (against contracts/fields.json) ----------

type FieldDef = { name: string; type: "string" | "integer" | "number" | "boolean"; options?: string[] };

/** Returns problems with an application: unknown keys (which also keeps out names and other personal data), missing fields, wrong types. */
export function applicationProblems(app: Record<string, unknown>, fields: FieldDef[]): string[] {
  const out: string[] = [];
  const byName = new Map(fields.map((f) => [f.name, f]));
  for (const k of Object.keys(app)) if (!byName.has(k)) out.push(`"${k}" is not an application field`);
  for (const f of fields) {
    const v = app[f.name];
    if (v === undefined) { out.push(`"${f.name}" is missing`); continue; }
    if (f.type === "boolean" && typeof v !== "boolean") out.push(`"${f.name}" must be true or false`);
    if ((f.type === "number" || f.type === "integer") && (typeof v !== "number" || !Number.isFinite(v) || v < 0)) out.push(`"${f.name}" must be a non-negative number`);
    if (f.type === "integer" && typeof v === "number" && !Number.isInteger(v)) out.push(`"${f.name}" must be a whole number`);
    if (f.type === "string" && (typeof v !== "string" || (f.options && !f.options.includes(v)))) out.push(`"${f.name}" must be one of: ${(f.options ?? []).join(", ")}`);
  }
  return out;
}

// ---------- store ----------

export type ReadResult = { events: MemoryEvent[]; errors: { line: number; error: string }[]; exists: boolean };

/** Read every event. A malformed line is reported with its line number, never skipped silently. */
export function readEvents(file = memoryFile()): ReadResult {
  if (!existsSync(file)) return { events: [], errors: [], exists: false };
  const events: MemoryEvent[] = [];
  const errors: { line: number; error: string }[] = [];
  readFileSync(file, "utf8").split("\n").forEach((raw, i) => {
    if (!raw.trim()) return;
    let json: unknown;
    try { json = JSON.parse(raw); } catch (e) { errors.push({ line: i + 1, error: `not JSON: ${(e as Error).message}` }); return; }
    const p = MemoryEvent.safeParse(json);
    if (p.success) events.push(p.data);
    else errors.push({ line: i + 1, error: p.error.issues.map((x) => `${x.path.join(".") || "(root)"}: ${x.message}`).join("; ") });
  });
  return { events, errors, exists: true };
}

export type Record_ = { submission: Submission; status: Status; decisions: ReviewDecision[]; replacedBy: string | null };
export type Reduced = { records: Map<string, Record_>; problems: string[] };

/**
 * Fold the event log into one record per submission. Deterministic: events are applied in file order.
 * Allowed transitions: submitted -> approved | rejected; approved -> superseded. Anything else is a problem and is ignored.
 * An approval by the submitter is a problem and is ignored: no reviewer approves their own comment.
 */
export function reduce(events: MemoryEvent[]): Reduced {
  const records = new Map<string, Record_>();
  const problems: string[] = [];
  for (const e of events) {
    if (e.type !== "decision") {
      if (records.has(e.eventId)) problems.push(`duplicate event id ${e.eventId}`);
      else records.set(e.eventId, { submission: e, status: "submitted", decisions: [], replacedBy: null });
      continue;
    }
    const r = records.get(e.ref);
    if (!r) { problems.push(`decision ${e.eventId} refers to unknown event ${e.ref}`); continue; }
    const next: Status | null =
      e.action === "approve" && r.status === "submitted" ? "approved"
      : e.action === "reject" && r.status === "submitted" ? "rejected"
      : e.action === "supersede" && r.status === "approved" ? "superseded"
      : null;
    if (!next) { problems.push(`decision ${e.eventId}: cannot ${e.action} ${e.ref} while it is ${r.status}`); continue; }
    if (e.action === "approve" && e.reviewer.trim().toLowerCase() === r.submission.reviewer.trim().toLowerCase()) {
      problems.push(`decision ${e.eventId}: ${e.reviewer} cannot approve their own submission ${e.ref}`);
      continue;
    }
    r.status = next;
    r.decisions.push(e);
    if (next === "superseded") r.replacedBy = e.replacedBy;
  }
  return { records, problems };
}

export const loadRecords = (file = memoryFile()) => {
  const read = readEvents(file);
  return { ...read, ...reduce(read.events) };
};

function append(event: MemoryEvent, file: string) {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, JSON.stringify(MemoryEvent.parse(event)) + "\n");
}

// ---------- write API (for the CLI and, later, an app server action) ----------

export type AmbiguityInput = Omit<AmbiguityAnswer, "eventId" | "at" | "type">;
export type CorrectionInput = Omit<PermitCorrection, "eventId" | "at" | "type">;

/** Record a staff answer to a flagged ambiguity. It is stored as "submitted" and has no effect until approved. */
export function submitAmbiguityAnswer(input: AmbiguityInput, file = memoryFile()): AmbiguityAnswer {
  const e = AmbiguityAnswer.parse({ ...input, type: "ambiguity_answer", eventId: randomUUID(), at: new Date().toISOString() });
  append(e, file);
  return e;
}

/** Record a staff correction to a permit review. The application must match contracts/fields.json exactly. */
export function submitPermitCorrection(input: CorrectionInput, fields: FieldDef[], file = memoryFile()): PermitCorrection {
  const problems = applicationProblems(input.application, fields);
  if (problems.length) throw new Error(`application is not valid: ${problems.join("; ")}`);
  const e = PermitCorrection.parse({ ...input, type: "permit_correction", eventId: randomUUID(), at: new Date().toISOString() });
  append(e, file);
  return e;
}

/** Approve, reject or supersede a submission. Refuses transitions the reducer would ignore, so the log stays clean. */
export function decide(
  input: { action: ReviewDecision["action"]; ref: string; reviewer: string; comment: string; replacedBy?: string | null },
  file = memoryFile(),
): ReviewDecision {
  const e = ReviewDecision.parse({ ...input, replacedBy: input.replacedBy ?? null, type: "decision", eventId: randomUUID(), at: new Date().toISOString() });
  const { events, records, problems, errors } = loadRecords(file);
  if (errors.length) throw new Error(`memory file has malformed lines (${errors.map((x) => x.line).join(", ")}); fix them first`);
  const after = reduce([...events, e]);
  const fresh = after.problems.filter((p) => !problems.includes(p));
  if (fresh.length) throw new Error(fresh.join("; "));
  if (e.replacedBy && !records.has(e.replacedBy)) throw new Error(`replacedBy ${e.replacedBy} is not a recorded submission`);
  append(e, file);
  return e;
}

// ---------- read API ----------

export type ListFilter = { lawHash?: string; citation?: string; status?: Status; type?: Submission["type"] };

export function list(filter: ListFilter = {}, file = memoryFile()): Record_[] {
  const { records } = loadRecords(file);
  return [...records.values()].filter((r) =>
    (!filter.lawHash || r.submission.law.hash === filter.lawHash)
    && (!filter.citation || ws(r.submission.citation) === ws(filter.citation))
    && (!filter.status || r.status === filter.status)
    && (!filter.type || r.submission.type === filter.type));
}

export type AnswerLookup =
  | { status: "used"; answer: string; eventIds: string[]; approvalIds: string[] }
  | { status: "not_used"; reason: string; eventIds: string[] };

/**
 * Find an approved staff answer for a flagged requirement in a later factory run.
 * Used only if: the store reads cleanly, the law hash matches, the citation and source quote match exactly,
 * the record is approved (not submitted, rejected or superseded), and active approvals do not disagree.
 */
export function findApprovedAnswer(key: { lawHash: string; citation: string; sourceQuote: string }, read: ReturnType<typeof loadRecords>): AnswerLookup {
  if (!read.exists) return { status: "not_used", reason: "no memory file", eventIds: [] };
  if (read.errors.length) return { status: "not_used", reason: `memory file has malformed lines: ${read.errors.map((e) => e.line).join(", ")}`, eventIds: [] };
  const sameClause = [...read.records.values()].filter((r) =>
    r.submission.type === "ambiguity_answer" && ws(r.submission.citation) === ws(key.citation) && ws(r.submission.sourceQuote) === ws(key.sourceQuote));
  if (!sameClause.length) return { status: "not_used", reason: "no record for this citation and source quote", eventIds: [] };
  const sameLaw = sameClause.filter((r) => r.submission.law.hash === key.lawHash);
  if (!sameLaw.length) return { status: "not_used", reason: "records exist only for a different law text (hash changed)", eventIds: sameClause.map((r) => r.submission.eventId) };
  const active = sameLaw.filter((r) => r.status === "approved");
  if (!active.length) {
    const states = sameLaw.map((r) => `${r.submission.eventId.slice(0, 8)} ${r.status}`).join(", ");
    return { status: "not_used", reason: `no approved record (${states})`, eventIds: sameLaw.map((r) => r.submission.eventId) };
  }
  const answers = new Set(active.map((r) => ws((r.submission as AmbiguityAnswer).proposedAnswer)));
  if (answers.size > 1) return { status: "not_used", reason: `${active.length} approved answers disagree; a person must supersede one`, eventIds: active.map((r) => r.submission.eventId) };
  return {
    status: "used",
    answer: (active[0].submission as AmbiguityAnswer).proposedAnswer,
    eventIds: active.map((r) => r.submission.eventId),
    approvalIds: active.flatMap((r) => r.decisions.filter((d) => d.action === "approve").map((d) => d.eventId)),
  };
}

/** A golden-case-shaped candidate from an approved permit correction. Output only: a person decides whether it joins golden/. */
export function candidateCase(eventId: string, file = memoryFile()) {
  const r = loadRecords(file).records.get(eventId);
  if (!r) throw new Error(`no submission ${eventId}`);
  if (r.submission.type !== "permit_correction") throw new Error(`${eventId} is an ${r.submission.type}, not a permit correction`);
  if (r.status !== "approved") throw new Error(`${eventId} is ${r.status}; only an approved correction becomes a candidate case`);
  const s = r.submission;
  return {
    id: `CANDIDATE-${s.eventId.slice(0, 8)}`,
    input: s.application,
    expected: s.expected,
    note: s.comment,
    provenance: {
      status: "candidate, not in golden/cases.json",
      submittedBy: s.reviewer, approvedBy: r.decisions.find((d) => d.action === "approve")?.reviewer,
      sourceEvents: [s.eventId, ...r.decisions.map((d) => d.eventId)],
      law: s.law, runId: s.runId, citation: s.citation, original: s.original,
    },
  };
}
