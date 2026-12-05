// SHARED CONTRACT. Owned by Emmanuel. Tell your partner before changing anything here.
import { z } from "zod";

export const Clause = z.object({
  id: z.string(),            // "C-5.12.B.2"
  citation: z.string(),      // "§5.12(B)(2)"
  text: z.string(),          // exact source text
  parent: z.string().nullable(),
  operative: z.boolean(),    // false for titles, purpose statements
});

export const Requirement = z.object({
  id: z.string(),            // "R-07"
  clauseIds: z.array(z.string()),
  citation: z.string(),
  kind: z.enum(["condition", "threshold", "exception", "definition", "procedure"]),
  summary: z.string(),
  sourceQuote: z.string(),   // exact words from the clause
  fields: z.array(z.string()), // names from contracts/fields.json
  logic: z.string(),         // e.g. "nonResidentEmployees <= 1"
  overrides: z.array(z.string()), // for kind=exception: requirement ids it waives
  ambiguity: z.object({
    flagged: z.boolean(),
    question: z.string().nullable(),
    resolution: z.string().nullable(),
    resolvedBy: z.enum(["human", "default-assumption"]).nullable(),
  }),
});

export const TestCase = z.object({
  id: z.string(),            // "T-07-03"
  requirementId: z.string(),
  kind: z.enum(["positive", "negative", "boundary", "exception"]),
  input: z.record(z.any()),  // partial Application
  expectedPass: z.boolean(),
  rationale: z.string(),
});

export const RuleResult = z.object({
  requirementId: z.string(),
  citation: z.string(),
  applies: z.boolean(),
  pass: z.boolean(),
  reason: z.string(),
});

export const TraceRow = z.object({
  clauseId: z.string(),
  requirementIds: z.array(z.string()),
  testIds: z.array(z.string()),
  code: z.array(z.object({ file: z.string(), fn: z.string(), lines: z.tuple([z.number(), z.number()]) })),
  status: z.enum(["covered", "untested", "unimplemented", "non-operative"]),
});

export const Catch = z.object({
  id: z.string(),            // "K-001"
  at: z.string(),            // ISO time
  station: z.string(),       // "6-run-and-repair"
  type: z.enum([
    "test_failure_repaired", "test_disputed", "orphan_code_removed", "uncovered_clause",
    "ambiguity_flagged", "regression_blocked", "schema_retry", "compile_error_repaired",
  ]),
  requirementId: z.string().nullable(),
  clauseId: z.string().nullable(),
  summary: z.string(),       // one plain sentence: what the agent got wrong
  evidence: z.string().nullable(), // failing test / missing clause / etc.
  before: z.string().nullable(),   // code or text before fix
  after: z.string().nullable(),    // code or text after fix
});

export const StationStatus = z.object({
  id: z.string(),            // "1-parse"
  name: z.string(),
  status: z.enum(["pending", "running", "passed", "failed"]),
  counts: z.record(z.number()), // e.g. { clauses: 22 }
  ms: z.number().nullable(),
});

export const RunSummary = z.object({
  runId: z.string(),
  law: z.object({ title: z.string(), city: z.string(), sourceUrl: z.string(), version: z.string() }),
  model: z.string(),
  stations: z.array(StationStatus),
  totals: z.object({
    clauses: z.number(), requirements: z.number(), tests: z.number(),
    testsPassing: z.number(), clauseCoverage: z.number(), catches: z.number(),
  }),
});

export const Scoreboard = z.object({
  goldenTotal: z.number(),
  baseline: z.object({ passed: z.number(), failures: z.array(z.object({ caseId: z.string(), expected: z.string(), got: z.string(), note: z.string() })) }),
  factory: z.object({ passed: z.number(), failures: z.array(z.object({ caseId: z.string(), expected: z.string(), got: z.string(), note: z.string() })) }),
});

export const GoldenCase = z.object({
  id: z.string(),            // "G-01"
  input: z.record(z.any()),  // full Application
  expected: z.object({
    decision: z.enum(["approved", "corrections_needed"]),
    citations: z.array(z.string()), // citations of every issue that must be raised
  }),
  note: z.string(),          // why, in plain words, pointing at the law
});

export type Clause = z.infer<typeof Clause>;
export type Requirement = z.infer<typeof Requirement>;
export type TestCase = z.infer<typeof TestCase>;
export type RuleResult = z.infer<typeof RuleResult>;
export type TraceRow = z.infer<typeof TraceRow>;
export type Catch = z.infer<typeof Catch>;
export type RunSummary = z.infer<typeof RunSummary>;
export type Scoreboard = z.infer<typeof Scoreboard>;
export type GoldenCase = z.infer<typeof GoldenCase>;
export type Application = Record<string, string | number | boolean>;

// Files in a run folder (data/latest and app/src/data/latest):
// summary.json      RunSummary
// clauses.json      Clause[]
// requirements.json Requirement[]
// tests.json        TestCase[]
// test-results.json { testId, pass, got }[]
// trace.json        TraceRow[]
// catches.json      Catch[]
// scoreboard.json   Scoreboard
// code.json         { file, content }[]   (rules source, for the trace view)
// rules/index.ts    export function review(app: Application): { decision, results: RuleResult[], letter: string }
