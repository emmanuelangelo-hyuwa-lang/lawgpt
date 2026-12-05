// Scores every approach we actually built on the same human-written golden cases, with exact McNemar tests.
// Writes data/latest/comparison.json (+ app copy) and snapshots each evaluated approach into data/approaches/<id>/.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { GoldenCase } from "../contracts/types.js";
import { readJson } from "../factory/util.js";

type Approach = {
  id: string; label: string; model: string; kind: "single" | "factory";
  note: string; source: string; // run dir (factory) or baseline file (single)
};

const A: Approach[] = [
  { id: "single-sol", label: "Single agent", model: "gpt-6.1-sol", kind: "single", source: "data/baseline/review.gpt-6.1-sol.ts", note: "One prompt: law + fields in, checker out. No tests, no review." },
  { id: "factory-nohuman-sol", label: "Factory, no human answers", model: "gpt-6.1-sol", kind: "factory", source: "data/runs/run-20261205-171249", note: "All 17 ambiguities left to the model's conservative default." },
  { id: "factory-v1-sol", label: "Factory v1", model: "gpt-6.1-sol", kind: "factory", source: "data/runs/run-20261205-172534", note: "8 stations + 1 human ambiguity answer (R-30)." },
  { id: "factory-v2-sol", label: "Factory v2", model: "gpt-6.1-sol", kind: "factory", source: "data/runs/run-20261205-173608", note: "v1 + independent requirement reviewer." },
  { id: "factory-v3-sol", label: "Factory v3 (shipped)", model: "gpt-6.1-sol", kind: "factory", source: "data/runs/run-20261205-184944", note: "v2 + reviewer sees every cited clause and related exceptions, staff answers rewrite the logic, unfailable rules go to staff." },
  { id: "single-mini", label: "Single agent", model: "gpt-5.4-mini", kind: "single", source: "data/baseline/review.gpt-5.4-mini.ts", note: "Same single prompt on a smaller model." },
  { id: "factory-v1-mini", label: "Factory v1", model: "gpt-5.4-mini", kind: "factory", source: "data/runs/run-20261205-172440", note: "8 stations on the smaller model." },
  { id: "factory-v2-mini", label: "Factory v2", model: "gpt-5.4-mini", kind: "factory", source: "data/runs/run-20261205-172704", note: "v1 + independent requirement reviewer, smaller model." },
  { id: "factory-v3-mini", label: "Factory v3", model: "gpt-5.4-mini", kind: "factory", source: "data/runs/run-20261205-184942", note: "v3 factory on the smaller model." },
];

// --- statistics -------------------------------------------------------------
const choose = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
/** Exact two-sided McNemar test on discordant pairs b (only A right) and c (only B right). */
function mcnemar(b: number, c: number): number {
  const n = b + c;
  if (n === 0) return 1;
  let tail = 0;
  for (let k = 0; k <= Math.min(b, c); k++) tail += choose(n, k);
  return Math.min(1, (2 * tail) / 2 ** n);
}
/** Wilson 95% interval for a proportion. */
function wilson(x: number, n: number): [number, number] {
  const z = 1.96, p = x / n, d = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / d, half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}
/** Smallest number of one-sided discordant cases that would reach p < 0.05. */
const minDiscordant = () => { let n = 1; while (mcnemar(n, 0) >= 0.05) n++; return n; };

// --- scoring ----------------------------------------------------------------
const norm = (c: string) => c.toLowerCase().replace(/\s+/g, "").replace(/^§+/, "").replace(/\)\(|\(|\)/g, "/").replace(/\/+$/, "").replace(/\/+/g, "/");
const raised = (exp: string, got: string[]) => got.map(norm).some((g) => g === norm(exp) || g.startsWith(norm(exp) + "/"));

type Out = { decision: string; citations: string[] };
async function runner(a: Approach): Promise<(app: GoldenCase["input"]) => Out> {
  const file = a.kind === "single" ? a.source : `${a.source}/rules/index.ts`;
  const mod = await import(`${pathToFileURL(resolve(file)).href}?v=${Date.now()}`);
  if (a.kind === "single") return (app) => mod.review(app);
  return (app) => {
    const r = mod.review(app);
    // Older runs' index.ts predates the `issues` field: read citations from the letter instead.
    const cites: string[] = r.issues
      ? r.issues.map((i: { citation: string }) => i.citation)
      : String(r.letter).split("\n").filter((l: string) => /^\d+\./.test(l)).map((l: string) => l.match(/\((§.*)\)\s*$/)?.[1] ?? "");
    return { decision: r.decision, citations: cites };
  };
}

const golden: GoldenCase[] = readJson("golden/cases.json");
const results: Record<string, boolean[]> = {};
const approaches = [];

const strictResults: Record<string, boolean[]> = {};
// Strict: right decision, every expected citation raised, AND no unrelated citation raised.
const related = (got: string, exp: string[]) => exp.some((e) => { const g = norm(got), x = norm(e); return g === x || g.startsWith(x + "/") || x.startsWith(g + "/"); });

for (const a of A) {
  // Historical run folders are gitignored; a fresh checkout uses the committed snapshot instead.
  const snapshot = `data/approaches/${a.id}`;
  if (a.kind === "factory" && !existsSync(a.source) && existsSync(snapshot)) a.source = snapshot;
  if (!existsSync(a.source)) throw new Error(`${a.id}: input ${a.source} is missing`);
  const run = await runner(a);
  results[a.id] = []; strictResults[a.id] = [];
  for (const g of golden) {
    let lenient = false, strict = false;
    try {
      const o = run(g.input);
      lenient = o.decision === g.expected.decision && g.expected.citations.every((c) => raised(c, o.citations));
      strict = lenient && o.citations.every((c) => related(c, g.expected.citations));
    } catch { /* a crash counts as wrong */ }
    results[a.id].push(lenient); strictResults[a.id].push(strict);
  }
  const passed = results[a.id].filter(Boolean).length;
  const strictPassed = strictResults[a.id].filter(Boolean).length;
  let process: Record<string, number> = { requirements: 0, tests: 0, testsPassing: 0, tracedClausePct: 0, ambiguitiesFlagged: 0, requirementCorrections: 0, catches: 0 };
  if (a.kind === "factory") {
    const s = readJson(`${a.source}/summary.json`);
    const c: { type: string }[] = readJson(`${a.source}/catches.json`);
    process = {
      requirements: s.totals.requirements, tests: s.totals.tests, testsPassing: s.totals.testsPassing,
      tracedClausePct: Math.round(s.totals.clauseCoverage * 100), ambiguitiesFlagged: c.filter((x) => x.type === "ambiguity_flagged").length,
      requirementCorrections: c.filter((x) => x.type === "uncovered_clause").length, catches: c.length,
    };
    // Snapshot the evaluated code so the comparison is reproducible from the repo.
    const dst = snapshot;
    if (a.source !== dst) {
      rmSync(dst, { recursive: true, force: true });
      mkdirSync(dst, { recursive: true });
      for (const f of ["summary.json", "catches.json", "requirements.json", "tests.json", "rules"]) cpSync(`${a.source}/${f}`, `${dst}/${f}`, { recursive: true });
    }
    const appDst = `app/src/data/approaches/${a.id}`;
    mkdirSync(appDst, { recursive: true });
    for (const f of ["summary.json", "catches.json"]) cpSync(`${dst}/${f}`, `${appDst}/${f}`);
  }
  approaches.push({ ...a, source: a.kind === "factory" ? `data/approaches/${a.id}` : a.source, passed, total: golden.length, accuracy: passed / golden.length, ci95: wilson(passed, golden.length), strictPassed, strictCi95: wilson(strictPassed, golden.length), process });
}

// Paired comparisons: every factory variant vs the single agent on the same model, plus pooled across models.
const pair = (x: string, y: string, label: string, R: Record<string, boolean[]> = results) => {
  const X = R[x], Y = R[y];
  let b = 0, c = 0;
  X.forEach((v, i) => { if (v && !Y[i]) b++; if (!v && Y[i]) c++; });
  return { label, a: x, b: y, factoryOnlyRight: b, singleOnlyRight: c, n: X.length, diff: (X.filter(Boolean).length - Y.filter(Boolean).length) / X.length, pValue: mcnemar(b, c) };
};
const comparisons = [
  pair("factory-v3-sol", "single-sol", "Factory v3 vs single agent (gpt-6.1-sol)"),
  pair("factory-v2-sol", "single-sol", "Factory v2 vs single agent (gpt-6.1-sol)"),
  pair("factory-v1-sol", "single-sol", "Factory v1 vs single agent (gpt-6.1-sol)"),
  pair("factory-nohuman-sol", "single-sol", "Factory without human answers vs single agent (gpt-6.1-sol)"),
  pair("factory-v3-mini", "single-mini", "Factory v3 vs single agent (gpt-5.4-mini)"),
  pair("factory-v2-mini", "single-mini", "Factory v2 vs single agent (gpt-5.4-mini)"),
  pair("factory-v1-mini", "single-mini", "Factory v1 vs single agent (gpt-5.4-mini)"),
  pair("factory-v1-sol", "factory-nohuman-sol", "One human answer (R-30) vs none"),
  pair("factory-v3-sol", "single-sol", "Strict scoring: factory v3 vs single agent (gpt-6.1-sol)", strictResults),
  pair("factory-v3-mini", "single-mini", "Strict scoring: factory v3 vs single agent (gpt-5.4-mini)", strictResults),
  pair("factory-v3-sol", "factory-v2-sol", "Strict scoring: factory v3 vs v2 (gpt-6.1-sol)", strictResults),
  pair("factory-v3-mini", "factory-v2-mini", "Strict scoring: factory v3 vs v2 (gpt-5.4-mini)", strictResults),
];
{ // pooled: the same 28 applications under two models. 56 pairs, but NOT 56 independent applications.
  const X = [...results["factory-v3-sol"], ...results["factory-v3-mini"]], Y = [...results["single-sol"], ...results["single-mini"]];
  let b = 0, c = 0; X.forEach((v, i) => { if (v && !Y[i]) b++; if (!v && Y[i]) c++; });
  comparisons.push({ label: "Both models together (same 28 applications twice, not independent)", a: "factory-v3", b: "single", factoryOnlyRight: b, singleOnlyRight: c, n: X.length, diff: (X.filter(Boolean).length - Y.filter(Boolean).length) / X.length, pValue: mcnemar(b, c) });
}

const out = {
  goldenTotal: golden.length,
  method: "Exact two-sided McNemar test on paired golden cases (same case, two approaches). 95% intervals are Wilson intervals. Lenient scoring: right decision and every expected citation raised. Strict scoring also fails a case if any unrelated citation is raised.",
  minDiscordantForSignificance: minDiscordant(),
  approaches,
  comparisons,
  perCase: golden.map((g, i) => ({ caseId: g.id, note: g.note, expected: g.expected, results: Object.fromEntries(Object.keys(results).map((k) => [k, results[k][i]])), strict: Object.fromEntries(Object.keys(strictResults).map((k) => [k, strictResults[k][i]])) })),
};
for (const dst of ["data/latest", "app/src/data/latest"]) writeFileSync(`${dst}/comparison.json`, JSON.stringify(out, null, 2) + "\n");

console.log(`\n${"approach".padEnd(34)} model          golden  strict   95% CI`);
for (const a of approaches) console.log(`${a.label.padEnd(34)} ${a.model.padEnd(14)} ${String(a.passed).padStart(2)}/${a.total}   ${String(a.strictPassed).padStart(2)}/${a.total}   ${(a.ci95[0] * 100).toFixed(0)}–${(a.ci95[1] * 100).toFixed(0)}%`);
console.log("");
for (const c of comparisons) console.log(`${c.label.padEnd(62)} only-factory ${c.factoryOnlyRight}  only-single ${c.singleOnlyRight}  p = ${c.pValue.toFixed(3)}`);
console.log(`\nA difference needs at least ${out.minDiscordantForSignificance} one-sided discordant cases to reach p < 0.05.`);
