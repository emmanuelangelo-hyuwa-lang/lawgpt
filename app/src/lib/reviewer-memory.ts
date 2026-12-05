import "server-only";
import path from "node:path";
import {
  applicationProblems, candidateCase, decide, lawHashOfFile, list, loadRecords, submitAmbiguityAnswer, submitPermitCorrection,
} from "../../../factory/memory";
import fields from "../../../contracts/fields.json";
import { review } from "@/data/latest/rules";
import { getClauses, getRequirements, getSummary } from "./data";

type Fact = string | number | boolean;
type FieldList = Parameters<typeof applicationProblems>[1];
const fieldList = fields.fields as FieldList;
const root = path.resolve(process.cwd(), "..");
const store = () => path.resolve(root, process.env.CODEBOOK_MEMORY || "data/memory/reviews.jsonl");

export class FeedbackError extends Error {}
function required(form: FormData, key: string, max: number) {
  const raw = form.get(key);
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value || value.length > max) throw new FeedbackError(`Enter ${key} (up to ${max} characters).`);
  return value;
}

function checkedStore() {
  const file = store();
  const { errors, problems } = loadRecords(file);
  if (errors.length || problems.length) {
    throw new FeedbackError("The feedback log needs repair. Ask the operator to run npm run memory -- check.");
  }
  return file;
}

export async function recordCorrection(application: Record<string, Fact>, runId: string, form: FormData) {
  if (!application || typeof application !== "object" || applicationProblems(application, fieldList).length) {
    throw new FeedbackError("The application facts are invalid. Generate a new draft.");
  }
  const [summary, clauses] = await Promise.all([getSummary(), getClauses()]);
  if (summary.runId !== runId) throw new FeedbackError("The published run changed. Generate a new draft.");
  const subject = clauses.find(c => c.id === form.get("clause"));
  if (!subject) throw new FeedbackError("Select the clause this feedback concerns.");
  const decision = form.get("expected");
  if (decision !== "approved" && decision !== "corrections_needed") throw new FeedbackError("Select an expected decision.");
  const citations = [...new Set(form.getAll("citations").map(String))];
  if (citations.some(c => !clauses.some(clause => clause.citation === c))) throw new FeedbackError("Choose citations from this ordinance.");
  if ((decision === "approved") !== (citations.length === 0)) {
    throw new FeedbackError("An approval has no issue citations. For corrections, select at least one.");
  }
  const draft = review(application);
  if (draft.decision !== "approved" && draft.decision !== "corrections_needed") throw new FeedbackError("The draft has an unknown decision.");
  const originalCitations = draft.issues.map(issue => issue.citation);
  const event = submitPermitCorrection({
    application, original: { decision: draft.decision, citations: originalCitations }, expected: { decision, citations },
    law: { sourceUrl: summary.law.sourceUrl, version: summary.law.version, hash: lawHashOfFile(path.join(root, "laws/v1.txt")) },
    runId: summary.runId, citation: subject.citation, sourceQuote: subject.text, requirementId: null,
    reviewer: required(form, "reviewer", 80), comment: required(form, "reason", 4000),
  }, fieldList, checkedStore());
  return { eventId: event.eventId, runId: event.runId, version: event.law.version, hash: event.law.hash };
}

export async function recordAnswer(requirementId: string, runId: string, form: FormData) {
  const [summary, requirements] = await Promise.all([getSummary(), getRequirements()]);
  const req = requirements.find(r => r.id === requirementId);
  if (summary.runId !== runId || !req?.ambiguity.flagged || req.ambiguity.resolvedBy !== "default-assumption") {
    throw new FeedbackError("This requirement is no longer using a default. Refresh its trace.");
  }
  const proposedAnswer = required(form, "answer", 4000);
  const event = submitAmbiguityAnswer({
    law: { sourceUrl: summary.law.sourceUrl, version: summary.law.version, hash: lawHashOfFile(path.join(root, "laws/v1.txt")) },
    runId, citation: req.citation, sourceQuote: req.sourceQuote, requirementId: req.id, question: req.ambiguity.question,
    reviewer: required(form, "reviewer", 80), comment: proposedAnswer, proposedAnswer,
  }, checkedStore());
  return event.eventId;
}

export function feedbackRecords() {
  const file = checkedStore();
  return list({}, file).reverse().map(record => ({
    ...record,
    candidate: record.status === "approved" && record.submission.type === "permit_correction"
      ? candidateCase(record.submission.eventId, file) : null,
  }));
}

export function decideFeedback(ref: string, form: FormData) {
  const action = form.get("action");
  if (action !== "approve" && action !== "reject") throw new FeedbackError("Choose Approve or Reject.");
  const reviewer = required(form, "reviewer", 80);
  const comment = required(form, "reason", 4000);
  const file = checkedStore();
  const record = list({}, file).find(r => r.submission.eventId === ref);
  if (record?.status !== "submitted") throw new FeedbackError("This record is no longer awaiting a decision. Refresh the page.");
  if (record.submission.reviewer.toLowerCase().trim() === reviewer.toLowerCase()) {
    throw new FeedbackError("A different reviewer must decide this submission. You cannot approve or reject your own feedback.");
  }
  decide({ ref, action, reviewer, comment }, file);
}

export function feedbackMessage(error: unknown) {
  return error instanceof FeedbackError ? error.message : "The feedback store is unavailable. Check the server’s local storage and try again.";
}
