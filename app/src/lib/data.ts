import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

export type Clause = { id: string; citation: string; text: string; parent: string | null; operative: boolean };
export type Requirement = { id: string; clauseIds: string[]; citation: string; kind: string; summary: string };
export type TestCase = { id: string; requirementId: string; kind: string; rationale: string };
export type TraceRow = { clauseId: string; requirementIds: string[]; testIds: string[]; code: { file: string; fn: string; lines: [number, number] }[]; status: string };
export type Catch = { id: string; at: string; station: string; type: string; requirementId: string | null; clauseId: string | null; summary: string; evidence: string | null; before: string | null; after: string | null };
export type Summary = { runId: string; law: { title: string; city: string; sourceUrl: string; version: string }; model: string; stations: { id: string; name: string; status: string; counts: Record<string, number>; ms: number | null }[]; totals: { clauses: number; requirements: number; tests: number; testsPassing: number; clauseCoverage: number; catches: number } };
export type Scoreboard = { goldenTotal: number; baseline: { passed: number; failures: Failure[] }; factory: { passed: number; failures: Failure[] } };
type Failure = { caseId: string; expected: string; got: string; note: string };
export type CodeFile = { file: string; content: string };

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
export const getTrace = () => latest<TraceRow[]>("trace.json");
export const getCode = () => latest<CodeFile[]>("code.json");
