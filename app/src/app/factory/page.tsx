import Link from "next/link";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCatches, getComparison, getSummary, type Catch } from "@/lib/data";

const SEES: Record<string, [string, string]> = {
  "1-parse": ["Law text", "Deterministic. Splits the ordinance into clauses and marks which ones are operative."],
  "2-extract": ["Clauses + field list", "Turns each clause into a requirement with exact source quote and boolean logic. A second, independent agent re-reads every cited clause and every exception in the law and corrects the logic; a deterministic check asks it about scope when a clause names a category the logic ignores."],
  "3-ambiguity": ["Requirements", "Every term the law never defines goes to a human. A staff answer rewrites the requirement's logic; unanswered ones get a conservative default, written down."],
  "4-tests": ["Requirements only, never code", "Writes positive, negative and boundary tests. A deterministic gate rejects contradictory or impossible tests."],
  "5-codegen": ["Requirements only, never tests", "One TypeScript function per requirement, each tagged @implements. Must compile."],
  "6-run-and-repair": ["Code + test results", "Runs every test. Up to 3 repair rounds; disputed tests go to a blind adjudicator; any repair that breaks a passing test is reverted."],
  "7-trace": ["Code AST", "Every operative clause must reach a requirement, a test and code. Untraced code is deleted."],
  "8-publish": ["Verified rules", "Publishes the rule set and the review function the copilot calls. Rules no application field can fail are listed for staff, never counted as met."],
};

const TYPE: Record<string, string> = {
  ambiguity_flagged: "Undefined legal term sent to a human",
  uncovered_clause: "Requirement corrected by the independent reviewer",
  schema_retry: "Malformed model output rejected and re-asked",
  test_disputed: "Bad test rejected or quarantined",
  test_failure_repaired: "Failing code repaired",
  regression_blocked: "Repair that broke a passing test reverted",
  compile_error_repaired: "Code that did not compile repaired",
  orphan_code_removed: "Untraced code removed",
};

async function runCatches(id: string): Promise<Catch[]> {
  try { return JSON.parse(await readFile(path.join(process.cwd(), "src", "data", "approaches", id, "catches.json"), "utf8")); } catch { return []; }
}

export default async function FactoryPage() {
  const [summary, catches, cmp] = await Promise.all([getSummary(), getCatches(), getComparison()]);
  const factories = cmp.approaches.filter((a) => a.kind === "factory");
  const perRun = await Promise.all(factories.map(async (a) => ({ a, c: await runCatches(a.id) })));
  const types = [...new Set(perRun.flatMap((r) => r.c.map((x) => x.type)))];
  const corrections = catches.filter((c) => c.type === "uncovered_clause" && c.before);
  const flags = catches.filter((c) => c.type === "ambiguity_flagged");

  return <div className="space-y-16">
    <section className="max-w-3xl">
      <p className="eyebrow">How it was built</p>
      <h1 className="h1 mt-2">8 stations. No agent checks its own work.</h1>
      <p className="lede mt-3">The test writer never sees code. The coder never sees tests. A separate reviewer re-reads the law. Every gate is deterministic, and every time an agent got something wrong it is logged below with evidence.</p>
    </section>

    <section>
      <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        {summary.stations.map((s, i) => <li key={s.id} className="card p-5">
          <div className="flex items-center justify-between"><span className="mono text-xs text-stone-400">STATION {i + 1}</span><span className={`text-xs font-semibold ${s.status === "passed" ? "text-teal-700" : "text-red-500"}`}>{s.status}</span></div>
          <p className="mt-1 font-semibold text-stone-900">{s.name}</p>
          <p className="mt-1 text-xs text-stone-500">Sees: {SEES[s.id]?.[0]}</p>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">{SEES[s.id]?.[1]}</p>
          <p className="mono mt-3 text-xs text-stone-500">{Object.entries(s.counts).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>
        </li>)}
      </ol>
    </section>

    <section>
      <p className="eyebrow">Catch log, every factory run</p>
      <h2 className="h2 mt-2">What the agents got wrong, and which gate caught it</h2>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500"><tr><th className="px-4 py-2.5 font-medium">Catch</th>{perRun.map(({ a }) => <th key={a.id} className="px-3 py-2.5 text-center text-xs font-medium">{a.label}<br /><span className="text-stone-400">{a.model.replace("gpt-", "")} · {a.passed}/{a.total}</span></th>)}</tr></thead>
          <tbody>{types.map((t) => <tr key={t} className="border-b border-stone-100 last:border-0">
            <td className="px-4 py-2.5 text-stone-700">{TYPE[t] ?? t}</td>
            {perRun.map(({ a, c }) => { const n = c.filter((x) => x.type === t).length; return <td key={a.id} className={`px-3 py-2.5 text-center ${n ? "font-semibold text-stone-900" : "text-stone-300"}`}>{n || "·"}</td>; })}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-stone-500">Runs are the snapshots in <span className="mono">data/approaches/</span>. Golden score shown under each run name.</p>
    </section>

    <section>
      <p className="eyebrow">Shipped run · independent requirement review</p>
      <h2 className="h2 mt-2">{corrections.length} requirements were wrong before any code existed</h2>
      <div className="mt-6 space-y-3">{corrections.map((c) => <details key={c.id} className="card p-5">
        <summary className="cursor-pointer list-none"><span className="mono text-xs text-stone-400">{c.id} · {c.clauseId}</span><p className="mt-1 text-stone-800">{c.evidence}</p></summary>
        <div className="mono mt-4 grid gap-2 text-[13px]">
          <div className="rounded bg-red-50 px-3 py-2 text-red-900"><span className="select-none text-red-400">− </span>{c.before}</div>
          <div className="rounded bg-teal-50 px-3 py-2 text-teal-900"><span className="select-none text-teal-500">+ </span>{c.after}</div>
        </div>
        {c.clauseId && <Link className="next-link" href={`/trace?clause=${encodeURIComponent(c.clauseId)}`}>Trace clause {c.clauseId.replace("C-", "§")} →</Link>}
      </details>)}</div>
    </section>

    <section>
      <p className="eyebrow">Shipped run · ambiguity gate</p>
      <h2 className="h2 mt-2">{flags.length} terms the law never defines</h2>
      <p className="mt-2 max-w-3xl text-stone-600">A single agent decides these silently. Here each one is a question for staff, with the default the factory used until someone answers.</p>
      <ul className="mt-6 grid gap-3 md:grid-cols-2">{flags.map((c) => <li key={c.id} className="card p-4 text-sm"><span className="mono text-xs text-stone-400">{c.requirementId}</span><p className="mt-1 text-stone-700">{c.summary}</p>{c.requirementId && <Link className="next-link" href={`/trace?req=${encodeURIComponent(c.requirementId)}`}>Trace {c.requirementId} →</Link>}</li>)}</ul>
    </section>
    <Link className="next-link" href="/feedback">Review staff feedback →</Link>
  </div>;
}
