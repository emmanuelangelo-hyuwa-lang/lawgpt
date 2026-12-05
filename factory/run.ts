// Orchestrator. Usage: npm run factory -- --law laws/v1.txt [--city "Name"] [--title "Ordinance title"]
import "dotenv/config";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { z } from "zod";
import { RunSummary, StationStatus } from "../contracts/types.js";
type StationStatusT = z.infer<typeof StationStatus>;
import { readCatches, setRunDir } from "./catches.js";
import type { Ctx, Station } from "./stations/types.js";
import { parseStation } from "./stations/01-parse.js";
import { extractStation } from "./stations/02-extract.js";
import { ambiguityStation } from "./stations/03-ambiguity.js";
import { testsStation } from "./stations/04-tests.js";
import { codegenStation } from "./stations/05-codegen.js";
import { runAndRepairStation } from "./stations/06-run-and-repair.js";
import { traceStation } from "./stations/07-trace.js";
import { publishStation } from "./stations/08-publish.js";

// All 8 stations in order. Later prompts fill in the implementations; unimplemented ones stay "pending".
const ALL: { id: string; name: string }[] = [
  { id: "1-parse", name: "Clause Parser" },
  { id: "2-extract", name: "Requirement Extractor" },
  { id: "3-ambiguity", name: "Ambiguity Gate" },
  { id: "4-tests", name: "Test Writer" },
  { id: "5-codegen", name: "Code Generator" },
  { id: "6-run-and-repair", name: "Run + Repair" },
  { id: "7-trace", name: "Trace Auditor" },
  { id: "8-publish", name: "Publish" },
];
const IMPLEMENTED: Station[] = [parseStation, extractStation, ambiguityStation, testsStation, codegenStation, runAndRepairStation, traceStation, publishStation];

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function runId(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `run-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function main() {
  const lawPath = arg("law");
  if (!lawPath) throw new Error("usage: npm run factory -- --law laws/v1.txt");
  const lawLines = readFileSync(lawPath, "utf8").split(/\r?\n/);
  const sourceUrl = lawLines[0].trim();
  const firstText = lawLines.slice(1).find((l) => l.trim())?.trim() ?? basename(lawPath);
  const id = runId();
  const runDir = join("data", "runs", id);
  mkdirSync(runDir, { recursive: true });
  setRunDir(runDir);

  const stations: StationStatusT[] = ALL.map((s) => ({ id: s.id, name: s.name, status: "pending", counts: {}, ms: null }));
  const law = {
    title: arg("title") ?? firstText,
    city: arg("city") ?? "TODO(decide): city",
    sourceUrl,
    version: basename(lawPath).replace(/\.[^.]+$/, ""),
  };

  const writeSummary = () => {
    const get = (sid: string, key: string) => stations.find((s) => s.id === sid)?.counts[key] ?? 0;
    const summary = RunSummary.parse({
      runId: id,
      law,
      model: process.env.MODEL ?? "unknown",
      stations,
      totals: {
        clauses: get("1-parse", "clauses"),
        requirements: get("2-extract", "requirements"),
        tests: get("4-tests", "tests"),
        testsPassing: get("6-run-and-repair", "passing"),
        clauseCoverage: get("7-trace", "coverage") / 100,
        catches: readCatches(runDir).length,
      },
    });
    writeFileSync(join(runDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
  };
  writeSummary();

  const ctx: Ctx = { runDir, lawPath, sourceUrl, lawLines, law };
  console.log(`run ${id} on ${lawPath} (model ${process.env.MODEL ?? "unset"})`);

  for (const st of stations) {
    const impl = IMPLEMENTED.find((s) => s.id === st.id);
    if (!impl) {
      console.log(`- ${st.id}: not built yet, stopping here`);
      break;
    }
    st.status = "running";
    writeSummary();
    const t0 = Date.now();
    let result;
    try {
      result = await impl.run(ctx);
    } catch (e) {
      result = { ok: false, counts: {}, message: e instanceof Error ? e.message : String(e) };
    }
    st.ms = Date.now() - t0;
    st.counts = result.counts;
    st.status = result.ok ? "passed" : "failed";
    writeSummary();
    console.log(`- ${st.id}: ${st.status} ${JSON.stringify(result.counts)} (${st.ms} ms)`);
    if (!result.ok) {
      console.error(`GATE FAILED at ${st.id}: ${result.message}`);
      process.exitCode = 1;
      return;
    }
    await impl.post?.(ctx);
  }
  console.log(`output: ${runDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
