// Reviewer memory CLI. Usage: npm run memory -- <command> [...]
//
//   submit <input.json> [--law laws/v1.txt]     record an ambiguity answer or permit correction (status: submitted)
//   approve <id> --reviewer R --comment "..."  a different reviewer approves it (only now can it affect a run)
//   reject  <id> --reviewer R --comment "..."
//   supersede <id> --reviewer R --comment "..." [--by <newer id>]
//   list [--status S] [--citation "§..."] [--type ambiguity_answer|permit_correction] [--law laws/v1.txt]
//   candidate <id>                              print a candidate regression case from an approved permit correction
//   check                                       report malformed lines and ignored decisions
//
// <id> may be any unique prefix of an event id. The store is data/memory/reviews.jsonl (or $CODEBOOK_MEMORY).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Clause, Requirement } from "../contracts/types.js";
import {
  candidateCase, decide, lawHashOfFile, list, loadRecords, memoryFile, submitAmbiguityAnswer, submitPermitCorrection,
  type Status, type Submission,
} from "../factory/memory.js";
import { loadFields, readJson } from "../factory/util.js";

const argv = process.argv.slice(2);
const opt = (name: string) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const need = (name: string) => { const v = opt(name); if (!v) throw new Error(`--${name} is required`); return v; };
const LATEST = "data/latest";

function resolveId(prefix: string | undefined): string {
  if (!prefix) throw new Error("an event id is required");
  const ids = [...loadRecords().records.keys()].filter((id) => id.startsWith(prefix));
  if (ids.length !== 1) throw new Error(ids.length ? `id prefix "${prefix}" is ambiguous` : `no submission with id "${prefix}"`);
  return ids[0];
}

function lawIdentity(lawPath: string) {
  const sourceUrl = readFileSync(lawPath, "utf8").split(/\r?\n/)[0].trim();
  const version = lawPath.split("/").pop()!.replace(/\.[^.]+$/, "");
  return { sourceUrl, version, hash: lawHashOfFile(lawPath) };
}

async function submit(path: string) {
  const input = readJson(path);
  const lawPath = opt("law") ?? input.lawPath ?? "laws/v1.txt";
  const law = lawIdentity(lawPath);
  const runId = input.runId ?? readJson(`${LATEST}/summary.json`).runId;
  const reqs: Requirement[] = existsSync(`${LATEST}/requirements.json`) ? readJson(`${LATEST}/requirements.json`) : [];
  const clauses: Clause[] = existsSync(`${LATEST}/clauses.json`) ? readJson(`${LATEST}/clauses.json`) : [];
  // Fill citation/quote/question from the run the reviewer was looking at, when they only gave a requirement id.
  const req = input.requirementId ? reqs.find((r) => r.id === input.requirementId) : undefined;
  if (input.requirementId && !req) throw new Error(`${input.requirementId} is not in ${LATEST}/requirements.json`);
  const common = {
    reviewer: input.reviewer, comment: input.comment, law, runId,
    citation: input.citation ?? req?.citation,
    sourceQuote: input.sourceQuote ?? req?.sourceQuote ?? clauses.find((c) => c.citation === input.citation)?.text,
    requirementId: input.requirementId ?? null,
  };

  let e: Submission;
  if (input.type === "ambiguity_answer") {
    e = submitAmbiguityAnswer({ ...common, question: input.question ?? req?.ambiguity.question ?? null, proposedAnswer: input.proposedAnswer });
  } else if (input.type === "permit_correction") {
    // "original" is what the published rules actually said for this application, computed here rather than typed in.
    let original = input.original;
    if (!original) {
      const { review } = await import(pathToFileURL(resolve(`${LATEST}/rules/index.ts`)).href);
      const out = review(input.application);
      original = { decision: out.decision, citations: [...new Set(out.issues.map((i: { citation: string }) => i.citation))] };
    }
    e = submitPermitCorrection({ ...common, application: input.application, original, expected: input.expected }, loadFields());
  } else throw new Error(`type must be "ambiguity_answer" or "permit_correction"`);
  console.log(`Recorded ${e.type} ${e.eventId} (status: submitted; it has no effect until another reviewer approves it)`);
  console.log(`  law ${law.version} ${law.hash.slice(0, 19)}…  run ${runId}  ${e.citation}${e.requirementId ? ` (${e.requirementId})` : ""}`);
}

function show(rs: ReturnType<typeof list>) {
  if (!rs.length) { console.log("(no records)"); return; }
  for (const r of rs) {
    const s = r.submission;
    const what = s.type === "ambiguity_answer" ? `answer: ${s.proposedAnswer}` : `expected ${s.expected.decision} [${s.expected.citations.join(", ")}], was ${s.original.decision} [${s.original.citations.join(", ")}]`;
    console.log(`${s.eventId}  ${r.status.toUpperCase().padEnd(10)} ${s.type}  ${s.citation}${s.requirementId ? ` (${s.requirementId} in ${s.runId})` : ""}`);
    console.log(`    law ${s.law.version} ${s.law.hash.slice(0, 19)}…  by ${s.reviewer} at ${s.at}`);
    console.log(`    "${s.comment}"`);
    console.log(`    ${what}`);
    for (const d of r.decisions) console.log(`    ${d.action}d by ${d.reviewer} at ${d.at}: "${d.comment}"${d.replacedBy ? ` (replaced by ${d.replacedBy})` : ""}`);
  }
}

async function main() {
  const cmd = argv[0];
  if (cmd === "submit") return submit(argv[1]);
  if (cmd === "approve" || cmd === "reject" || cmd === "supersede") {
    const ref = resolveId(argv[1]);
    const by = opt("by");
    const d = decide({ action: cmd, ref, reviewer: need("reviewer"), comment: need("comment"), replacedBy: by ? resolveId(by) : null });
    console.log(`${cmd}d ${ref} (decision ${d.eventId})`);
    return;
  }
  if (cmd === "list") {
    const law = opt("law");
    return show(list({ status: opt("status") as Status | undefined, citation: opt("citation"), type: opt("type") as Submission["type"] | undefined, lawHash: law ? lawHashOfFile(law) : undefined }));
  }
  if (cmd === "candidate") return console.log(JSON.stringify(candidateCase(resolveId(argv[1])), null, 2));
  if (cmd === "check") {
    const r = loadRecords();
    console.log(`${memoryFile()}: ${r.exists ? `${r.events.length} events, ${r.records.size} submissions` : "does not exist"}`);
    for (const e of r.errors) console.log(`  line ${e.line}: ${e.error}`);
    for (const p of r.problems) console.log(`  ignored: ${p}`);
    if (r.errors.length) process.exitCode = 1;
    return;
  }
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"));
}

main().catch((e) => { console.error(`error: ${e.message}`); process.exit(1); });
