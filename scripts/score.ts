// Scores the single-agent baseline and the factory on the human-written golden cases (golden/cases.json, never edited here).
// A case passes if the decision matches AND every expected citation is raised.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readJson } from "../factory/util.js";
import type { GoldenCase, Scoreboard } from "../contracts/types.js";

// "§23.22.170(E)(6)(b)" -> "23.22.170/e/6/b"
const path = (c: string) => c.toLowerCase().replace(/\s+/g, "").replace(/^§+/, "").replace(/\)\(|\(|\)/g, "/").replace(/\/+$/, "").replace(/\/+/g, "/");
// An expected citation is raised if a raised citation is the same clause or one of its sub-clauses.
const raised = (expected: string, got: string[]) => got.map(path).some((g) => g === path(expected) || g.startsWith(path(expected) + "/"));

type Out = { decision: string; citations: string[] };
type Failure = Scoreboard["baseline"]["failures"][number];

async function load(file: string) {
  return import(`${pathToFileURL(resolve(file)).href}?v=${Date.now()}`);
}

async function scoreSide(name: string, golden: GoldenCase[], run: (app: GoldenCase["input"]) => Out) {
  const failures: Failure[] = [];
  for (const g of golden) {
    const want = `${g.expected.decision} [${g.expected.citations.join(", ")}]`;
    let got: Out;
    try {
      got = run(g.input);
    } catch (e) {
      failures.push({ caseId: g.id, expected: want, got: "error", note: `${name} crashed on this application: ${e instanceof Error ? e.message : e}` });
      continue;
    }
    const missing = g.expected.citations.filter((c) => !raised(c, got.citations));
    const extra = got.citations.filter((c) => !g.expected.citations.some((e) => raised(e, [c]) || raised(c, [e])));
    const decisionOk = got.decision === g.expected.decision;
    if (decisionOk && missing.length === 0) continue;
    const note = [
      !decisionOk ? `Decision was "${got.decision}", should be "${g.expected.decision}".` : "",
      missing.length ? `Missed: ${missing.join(", ")}.` : "",
      extra.length ? `Also raised: ${extra.join(", ")}.` : "",
      `Case: ${g.note}`,
    ].filter(Boolean).join(" ");
    failures.push({ caseId: g.id, expected: want, got: `${got.decision} [${got.citations.join(", ")}]`, note });
  }
  return { passed: golden.length - failures.length, failures };
}

const golden: GoldenCase[] = readJson("golden/cases.json");

let baselineSide: Scoreboard["baseline"];
try {
  const base = await load("data/baseline/review.ts");
  baselineSide = await scoreSide("baseline", golden, (app) => base.review(app));
} catch (e) {
  const msg = e instanceof Error ? e.message : String(e);
  baselineSide = { passed: 0, failures: golden.map((g) => ({ caseId: g.id, expected: g.expected.decision, got: "error", note: `Baseline code did not load: ${msg}` })) };
}

const fac = await load("data/latest/rules/index.ts");
const factorySide = await scoreSide("factory", golden, (app) => {
  const r = fac.review(app);
  return { decision: r.decision, citations: (r.issues as { citation: string }[]).map((i) => i.citation) };
});

const board: Scoreboard = { goldenTotal: golden.length, baseline: baselineSide, factory: factorySide };
for (const dst of ["data/latest", "app/src/data/latest"]) {
  mkdirSync(dst, { recursive: true });
  writeFileSync(`${dst}/scoreboard.json`, JSON.stringify(board, null, 2) + "\n");
}
console.log(`\nSCOREBOARD  (${golden.length} golden cases)`);
console.log(`  Single agent: ${board.baseline.passed} / ${golden.length}`);
console.log(`  Factory:      ${board.factory.passed} / ${golden.length}`);
for (const [n, s] of [["Single agent", board.baseline], ["Factory", board.factory]] as const) {
  if (s.failures.length) console.log(`\n${n} failures:`);
  for (const f of s.failures) console.log(`  ${f.caseId}: ${f.note.slice(0, 220)}`);
}
