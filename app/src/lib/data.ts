import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type Clause = { id: string; citation: string; text: string; parent: string | null; operative: boolean };
export type Requirement = {
  id: string; clauseIds: string[]; citation: string; kind: string; summary: string; sourceQuote: string;
  fields: string[]; logic: string; overrides: string[];
  ambiguity: { flagged: boolean; question: string | null; resolution: string | null; resolvedBy: string | null };
};
export type TestCase = { id: string; requirementId: string; kind: string; input: Record<string, unknown>; expectedPass: boolean; rationale: string };
export type TestResult = { testId: string; pass: boolean; got: boolean };
export type TraceRow = { clauseId: string; requirementIds: string[]; testIds: string[]; code: { file: string; fn: string; lines: [number, number] }[]; status: string };
export type Catch = { id: string; at: string; station: string; type: string; requirementId: string | null; clauseId: string | null; summary: string; evidence: string | null; before: string | null; after: string | null };
export type Summary = { runId: string; law: { title: string; city: string; sourceUrl: string; version: string }; model: string; stations: { id: string; name: string; status: string; counts: Record<string, number>; ms: number | null }[]; totals: { clauses: number; requirements: number; tests: number; testsPassing: number; clauseCoverage: number; catches: number } };
type Failure = { caseId: string; expected: string; got: string; note: string };
export type Scoreboard = { goldenTotal: number; baseline: { passed: number; failures: Failure[] }; factory: { passed: number; failures: Failure[] } };
export type CodeFile = { file: string; content: string };
export type Approach = {
  id: string; label: string; model: string; kind: "single" | "factory"; note: string; passed: number; total: number; accuracy: number; ci95: [number, number]; strictPassed: number; strictCi95: [number, number];
  process: { requirements: number; tests: number; testsPassing: number; tracedClausePct: number; ambiguitiesFlagged: number; requirementCorrections: number; catches: number };
};
export type Comparison = { label: string; a: string; b: string; factoryOnlyRight: number; singleOnlyRight: number; n: number; diff: number; pValue: number };
export type ComparisonData = {
  goldenTotal: number; method: string; minDiscordantForSignificance: number; approaches: Approach[]; comparisons: Comparison[];
  perCase: { caseId: string; note: string; expected: { decision: string; citations: string[] }; results: Record<string, boolean>; strict: Record<string, boolean> }[];
};

async function latest<T>(file: string): Promise<T> {
  const raw = await readFile(path.join(process.cwd(), "src", "data", "latest", file), "utf8");
  return JSON.parse(raw) as T;
}

export const getSummary = () => latest<Summary>("summary.json");
export const getScoreboard = () => latest<Scoreboard>("scoreboard.json");
export const getCatches = () => latest<Catch[]>("catches.json");
export const getClauses = () => latest<Clause[]>("clauses.json");
export const getRequirements = () => latest<Requirement[]>("requirements.json");
export const getTests = () => latest<TestCase[]>("tests.json");
export const getTestResults = () => latest<TestResult[]>("test-results.json");
export const getTrace = () => latest<TraceRow[]>("trace.json");
export const getCode = () => latest<CodeFile[]>("code.json");
export const getComparison = () => latest<ComparisonData>("comparison.json");

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const fmtP = (p: number) => (p < 0.001 ? "< 0.001" : p.toFixed(p < 0.1 ? 3 : 2));
