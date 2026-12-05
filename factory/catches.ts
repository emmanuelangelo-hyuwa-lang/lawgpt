// Catch logger. Every gate that blocks something calls logCatch().
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Catch } from "../contracts/types.js";

let runDir: string | null = null;

export function setRunDir(dir: string) {
  runDir = dir;
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "catches.json");
  if (!existsSync(file)) writeFileSync(file, "[]\n");
}

export function readCatches(dir: string | null = runDir): Catch[] {
  if (!dir) return [];
  const file = join(dir, "catches.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
}

export type CatchInput = {
  station: string;
  type: Catch["type"];
  summary: string;
  requirementId?: string | null;
  clauseId?: string | null;
  evidence?: string | null;
  before?: string | null;
  after?: string | null;
};

export function logCatch(p: CatchInput): Catch | null {
  if (!runDir) {
    console.warn("[catch] no run dir set, catch not saved:", p.summary);
    return null;
  }
  const all = readCatches(runDir);
  const entry = Catch.parse({
    id: `K-${String(all.length + 1).padStart(3, "0")}`,
    at: new Date().toISOString(),
    station: p.station,
    type: p.type,
    requirementId: p.requirementId ?? null,
    clauseId: p.clauseId ?? null,
    summary: p.summary,
    evidence: p.evidence ?? null,
    before: p.before ?? null,
    after: p.after ?? null,
  });
  all.push(entry);
  writeFileSync(join(runDir, "catches.json"), JSON.stringify(all, null, 2) + "\n");
  console.log(`[catch ${entry.id}] ${entry.type} @ ${entry.station}: ${entry.summary}`);
  return entry;
}
