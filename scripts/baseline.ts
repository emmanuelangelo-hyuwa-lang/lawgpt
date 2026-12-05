// The single-agent baseline: ONE model call, same model as the factory. No tests, no repair, no checks. That's the point.
import "dotenv/config";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { callJSON, modelName } from "../factory/llm.js";
import { loadFields, readJson } from "../factory/util.js";

const law = readFileSync("laws/v1.txt", "utf8");
const clauses = readJson("data/latest/clauses.json") as { citation: string; operative: boolean }[];
// Same list of valid citation strings the factory works from, so a format mismatch never decides the score.
const validCitations = clauses.filter((c) => c.operative).map((c) => c.citation);

const system = `You are a software engineer. Build a permit checker from a city ordinance.
Write ONE TypeScript file that exports:
  export function review(app: Record<string, string | number | boolean>): { decision: "approved" | "corrections_needed"; citations: string[] }
It checks a home occupation permit application against the ordinance. "citations" lists the citation of every clause the application violates, each EXACTLY as written in validCitations. No imports, no I/O.
Output JSON: {"code": "<the full file>"}.`;
const user = JSON.stringify({
  ordinance: law,
  fields: loadFields().map(({ name, type, unit, options, help }) => ({ name, type, unit, options, help })),
  validCitations,
});

const out = await callJSON(z.object({ code: z.string().min(1) }), system, user, { station: "baseline" });
mkdirSync("data/baseline", { recursive: true });
writeFileSync("data/baseline/review.ts", out.code.trim() + "\n");
writeFileSync(`data/baseline/review.${modelName()}.ts`, out.code.trim() + "\n"); // kept per model for scripts/compare.ts
console.log(`baseline written: data/baseline/review.ts (${out.code.split("\n").length} lines, model ${modelName()})`);
