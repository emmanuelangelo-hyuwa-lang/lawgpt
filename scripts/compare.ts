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
  { id: "factory-v2-sol", label: "Factory v2 (shipped)", model: "gpt-6.1-sol", kind: "factory", source: "data/latest", note: "v1 + independent requirement reviewer." },
  { id: "single-mini", label: "Single agent", model: "gpt-5.4-mini", kind: "single", source: "data/baseline/review.gpt-5.4-mini.ts", note: "Same single prompt on a smaller model." },
  { id: "factory-v1-mini", label: "Factory v1", model: "gpt-5.4-mini", kind: "factory", source: "data/runs/run-20261205-172440", note: "8 stations on the smaller model." },
  { id: "factory-v2-mini", label: "Factory v2", model: "gpt-5.4-mini", kind: "factory", source: "data/runs/run-20261205-172704", note: "v1 + independent requirement reviewer, smaller model." },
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

for (const a of A) {
  if (!existsSync(a.source)) { console.warn(`skip ${a.id}: ${a.source} missing`); continue; }
  const run = await runner(a);
  results[a.id] = golden.map((g) => {
    try {
      const o = run(g.input);
      return o.decision === g.expected.decision && g.expected.citations.every((c) => raised(c, o.citations));
    } catch { return false; }
  });
  const passed = results[a.id].filter(Boolean).length;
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
    const dst = `data/approaches/${a.id}`;
    rmSync(dst, { recursive: true, force: true });
    mkdirSync(dst, { recursive: true });
    for (const f of ["summary.json", "catches.json", "requirements.json", "tests.json", "rules"]) cpSync(`${a.source}/${f}`, `${dst}/${f}`, { recursive: true });
  }
  approaches.push({ ...a, source: a.kind === "factory" ? `data/approaches/${a.id}` : a.source, passed, total: golden.length, accuracy: passed / golden.length, ci95: wilson(passed, golden.length), process });
}

// Paired comparisons: every factory variant vs the single agent on the same model, plus pooled across models.
const pair = (x: string, y: string, label: string) => {
  const X = results[x], Y = results[y];
  let b = 0, c = 0;
  X.forEach((v, i) => { if (v && !Y[i]) b++; if (!v && Y[i]) c++; });
  return { label, a: x, b: y, factoryOnlyRight: b, singleOnlyRight: c, n: X.length, diff: (X.filter(Boolean).length - Y.filter(Boolean).length) / X.length, pValue: mcnemar(b, c) };
};
const comparisons = [
  pair("factory-v2-sol", "single-sol", "Factory v2 vs single agent (gpt-6.1-sol)"),
  pair("factory-v1-sol", "single-sol", "Factory v1 vs single agent (gpt-6.1-sol)"),
  pair("factory-nohuman-sol", "single-sol", "Factory without human answers vs single agent (gpt-6.1-sol)"),
  pair("factory-v2-mini", "single-mini", "Factory v2 vs single agent (gpt-5.4-mini)"),
  pair("factory-v1-mini", "single-mini", "Factory v1 vs single agent (gpt-5.4-mini)"),
  pair("factory-v1-sol", "factory-nohuman-sol", "One human answer (R-30) vs none"),
];
{ // pooled: v2 vs single across both models (56 paired cases)
  const X = [...results["factory-v2-sol"], ...results["factory-v2-mini"]], Y = [...results["single-sol"], ...results["single-mini"]];
  let b = 0, c = 0; X.forEach((v, i) => { if (v && !Y[i]) b++; if (!v && Y[i]) c++; });
  comparisons.push({ label: "Pooled: factory v2 vs single agent, both models", a: "factory-v2", b: "single", factoryOnlyRight: b, singleOnlyRight: c, n: X.length, diff: (X.filter(Boolean).length - Y.filter(Boolean).length) / X.length, pValue: mcnemar(b, c) });
}

const out = {
  goldenTotal: golden.length,
  method: "Exact two-sided McNemar test on paired golden cases (same case, two approaches). 95% intervals are Wilson intervals.",
  minDiscordantForSignificance: minDiscordant(),
  approaches,
  comparisons,
  perCase: golden.map((g, i) => ({ caseId: g.id, note: g.note, expected: g.expected, results: Object.fromEntries(Object.keys(results).map((k) => [k, results[k][i]])) })),
};
for (const dst of ["data/latest", "app/src/data/latest"]) writeFileSync(`${dst}/comparison.json`, JSON.stringify(out, null, 2) + "\n");

console.log(`\n${"approach".padEnd(34)} model          golden   95% CI`);
for (const a of approaches) console.log(`${a.label.padEnd(34)} ${a.model.padEnd(14)} ${String(a.passed).padStart(2)}/${a.total}   ${(a.ci95[0] * 100).toFixed(0)}–${(a.ci95[1] * 100).toFixed(0)}%`);
console.log("");
for (const c of comparisons) console.log(`${c.label.padEnd(62)} only-factory ${c.factoryOnlyRight}  only-single ${c.singleOnlyRight}  p = ${c.pValue.toFixed(3)}`);
console.log(`\nA difference needs at least ${out.minDiscordantForSignificance} one-sided discordant cases to reach p < 0.05.`);
