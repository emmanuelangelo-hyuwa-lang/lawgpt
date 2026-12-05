import Link from "next/link";
import { fmtP, getComparison, getRequirements, getSummary, type Approach } from "@/lib/data";

function AccuracyChart({ approaches }: { approaches: Approach[] }) {
  const models = [...new Set(approaches.map((a) => a.model))];
  const rowH = 34, gap = 22, left = 230, width = 760, plotW = width - left - 140;
  const rows: ({ type: "model"; model: string } | { type: "bar"; a: Approach })[] = [];
  for (const m of models) { rows.push({ type: "model", model: m }); approaches.filter((a) => a.model === m).forEach((a) => rows.push({ type: "bar", a })); }
  let y = 10;
  const placed = rows.map((r) => { const at = y; y += r.type === "model" ? gap : rowH; return { r, at }; });
  const x = (v: number) => left + v * plotW;
  return <svg viewBox={`0 0 ${width} ${y + 30}`} className="w-full" role="img" aria-label="Golden-case accuracy by approach with 95% intervals">
    {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={6} y2={y} stroke="#e7e5e4" /><text x={x(t)} y={y + 18} fontSize="11" textAnchor="middle" fill="#78716c">{t * 100}%</text></g>)}
    {placed.map(({ r, at }, i) => r.type === "model"
      ? <text key={i} x={0} y={at + 14} fontSize="11" fontWeight="600" fill="#57534e" letterSpacing="1.2">{r.model.toUpperCase()}</text>
      : <g key={i}>
          <text x={0} y={at + 20} fontSize="13" fill="#1c1917">{r.a.label}</text>
          <rect x={left} y={at + 7} width={plotW * r.a.accuracy} height={18} rx={3} fill={r.a.kind === "single" ? "#a8a29e" : r.a.id.includes("nohuman") ? "#fca5a5" : "#0f766e"} />
          <line x1={x(r.a.ci95[0])} x2={x(r.a.ci95[1])} y1={at + 16} y2={at + 16} stroke="#1c1917" strokeWidth={1.5} />
          <line x1={x(r.a.ci95[0])} x2={x(r.a.ci95[0])} y1={at + 11} y2={at + 21} stroke="#1c1917" strokeWidth={1.5} />
          <line x1={x(r.a.ci95[1])} x2={x(r.a.ci95[1])} y1={at + 11} y2={at + 21} stroke="#1c1917" strokeWidth={1.5} />
          <text x={x(1) + 10} y={at + 20} fontSize="13" fontWeight="600" fill="#1c1917">{r.a.passed}/{r.a.total}<tspan fontWeight="400" fill="#78716c"> · strict {r.a.strictPassed}</tspan></text>
        </g>)}
  </svg>;
}

export default async function Results() {
  const [cmp, summary, reqs] = await Promise.all([getComparison(), getSummary(), getRequirements()]);
  const staffChecks = reqs.filter((r) => r.logic.trim() === "true" && r.kind !== "definition" && r.kind !== "exception").length;
  const get = (id: string) => cmp.approaches.find((a) => a.id === id)!;
  const single = get("single-sol"), factory = get("factory-v3-sol"), noHuman = get("factory-nohuman-sol"), v1 = get("factory-v1-sol");
  const main = cmp.comparisons[0];
  const human = cmp.comparisons.find((c) => c.a === "factory-v1-sol" && c.b === "factory-nohuman-sol")!;
  const strictSol = cmp.comparisons.find((c) => c.label.startsWith("Strict scoring") && c.a === "factory-v3-sol" && c.b === "single-sol")!;
  const strictMini = cmp.comparisons.find((c) => c.label.startsWith("Strict scoring") && c.a === "factory-v3-mini" && c.b === "single-mini")!;
  const singleMini = get("single-mini"), factoryMini = get("factory-v3-mini"), v2Mini = get("factory-v2-mini"), v2Sol = get("factory-v2-sol");
  const fixMini = cmp.comparisons.find((c) => c.a === "factory-v3-mini" && c.b === "factory-v2-mini")!;
  const differing = cmp.perCase.filter((c) => new Set(Object.values(c.results)).size > 1);

  const rows: [string, string, string, boolean][] = [
    ["Golden cases correct (human-written)", `${single.passed}/${single.total}`, `${factory.passed}/${factory.total}`, false],
    ["…strict: and no unrelated issue raised", `${single.strictPassed}/${single.total}`, `${factory.strictPassed}/${factory.total}`, false],
    ["Tests that check the code", "0", `${factory.process.testsPassing}/${factory.process.tests}`, true],
    ["Operative clauses traced to code + tests", "0%", `${factory.process.tracedClausePct}%`, true],
    ["Undefined legal terms surfaced to a human", "0 (decided silently)", String(factory.process.ambiguitiesFlagged), true],
    ["Requirement errors caught before code existed", "not checked", String(factory.process.requirementCorrections), true],
    ["Rules no form field can check, listed for staff", "not reported", `${staffChecks}, never counted as met`, true],
    ["Every rule cites the clause it implements", "no", "yes", true],
  ];

  return <div className="space-y-20">
    <section className="max-w-3xl">
      <p className="eyebrow">AI for Local Governments · Software factory</p>
      <h1 className="h1 mt-3">City law in. Audited permit software out.</h1>
      <p className="lede mt-4">Codebook compiled {summary.law.title} into {summary.totals.requirements} requirements, {summary.totals.tests} tests and {summary.totals.requirements} rule functions, each traced to the clause it implements. Below is how it compares with asking one agent to write the checker.</p>
    </section>

    <section>
      <p className="eyebrow">Same model ({factory.model}), same law, same 28 human-written test applications</p>
      <h2 className="h2 mt-2">Single agent vs Codebook factory</h2>
      <div className="card mt-6 overflow-hidden">
        <table className="w-full text-left">
          <thead className="border-b border-stone-200 bg-stone-50 text-sm text-stone-500">
            <tr><th className="px-6 py-3 font-medium"></th><th className="px-6 py-3 font-medium">Single agent</th><th className="px-6 py-3 font-medium text-teal-800">Codebook factory</th></tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b, win]) => <tr key={label} className="border-b border-stone-100 last:border-0">
              <td className="px-6 py-4 text-stone-700">{label}</td>
              <td className="px-6 py-4 text-xl font-semibold text-stone-500">{a}</td>
              <td className={`px-6 py-4 text-xl font-semibold ${win ? "text-teal-800" : "text-stone-900"}`}>{b}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-stone-600"><strong className="text-stone-900">On accuracy, no significant difference</strong>: the factory gets {main.factoryOnlyRight} case the single agent misses and misses {main.singleOnlyRight} it gets (exact McNemar p = {fmtP(main.pValue)}; strict scoring p = {fmtP(strictSol.pValue)}). A one-case edge is not evidence. The factory does not make the model smarter. It makes every decision the model took visible, tested and correctable.</p>
    </section>

    <section className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-center">
      <div>
        <p className="eyebrow">The statistically significant result</p>
        <h2 className="h2 mt-2">One human answer to a surfaced ambiguity fixed {human.factoryOnlyRight} of 28 cases.</h2>
        <p className="mt-4 leading-relaxed text-stone-600">The law says hazardous materials must be of a type and quantity <em>customarily found in a dwelling</em>, and never defines that term. Left alone, the agent picked the most cautious reading, which rejects every applicant. The factory flagged the term instead of hiding the choice. A person answered it in one line, and the same pipeline went from {noHuman.passed}/28 to {v1.passed}/28.</p>
        <p className="mt-3 text-sm text-stone-500">A single agent makes the same kind of interpretation silently. Nothing in its output says it happened.</p>
      </div>
      <div className="card grid grid-cols-3 items-center gap-2 p-8 text-center">
        <div><p className="text-5xl font-semibold text-red-400">{noHuman.passed}</p><p className="mt-1 text-sm text-stone-500">no human answers</p></div>
        <div className="text-3xl text-stone-300">→</div>
        <div><p className="text-5xl font-semibold text-teal-700">{v1.passed}</p><p className="mt-1 text-sm text-stone-500">1 human answer</p></div>
        <p className="col-span-3 mt-4 border-t border-stone-100 pt-4 text-sm text-stone-600">exact McNemar <strong className="text-stone-900">p = {fmtP(human.pValue)}</strong> · {human.factoryOnlyRight} cases fixed, 0 broken</p>
      </div>
    </section>

    <section>
      <p className="eyebrow">Fixing the factory, measured</p>
      <h2 className="h2 mt-2">v2 failed on a small model. Every failure had a cause we could fix.</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_1fr]">
        <div className="card grid grid-cols-2 gap-4 p-6 text-center">
          <div><p className="text-sm text-stone-500">gpt-5.4-mini, strict</p><p className="mt-2 text-4xl font-semibold"><span className="text-red-400">{v2Mini.strictPassed}</span> <span className="text-stone-300">→</span> <span className="text-teal-700">{factoryMini.strictPassed}</span></p><p className="mt-1 text-xs text-stone-500">v2 → v3 of 28 · p = {fmtP(fixMini.pValue)}</p></div>
          <div><p className="text-sm text-stone-500">gpt-6.1-sol, strict</p><p className="mt-2 text-4xl font-semibold"><span className="text-stone-500">{v2Sol.strictPassed}</span> <span className="text-stone-300">→</span> <span className="text-teal-700">{factory.strictPassed}</span></p><p className="mt-1 text-xs text-stone-500">v2 → v3 of 28</p></div>
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-stone-600">
          <p>Because every requirement, test and correction is on record, each wrong answer traced to one cause: a reviewer that saw only one clause, a staff answer that never changed the logic, an exception the reviewer could not see, a rule scoped to everyone instead of cottage-food operators. Each was fixed in the factory and both models were re-run; no generated code was edited by hand.</p>
          <p className="text-stone-500"><strong className="text-stone-700">Caveat:</strong> these fixes were found by studying golden-case failures, so the 28 cases are no longer a held-out test for v3. A fair measure needs new cases written by someone who has not seen them.</p>
        </div>
      </div>
    </section>

    <section>
      <p className="eyebrow">Every approach we built, scored on the same golden set</p>
      <h2 className="h2 mt-2">Accuracy with 95% intervals</h2>
      <div className="card mt-6 p-6"><AccuracyChart approaches={cmp.approaches} /></div>
      <div className="mt-6 grid gap-6 md:grid-cols-[1.3fr_1fr]">
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-500"><tr><th className="px-4 py-2.5 font-medium">Paired comparison</th><th className="px-4 py-2.5 font-medium">only A right</th><th className="px-4 py-2.5 font-medium">only B right</th><th className="px-4 py-2.5 font-medium">p</th></tr></thead>
            <tbody>{cmp.comparisons.map((c) => <tr key={c.label} className="border-b border-stone-100 last:border-0">
              <td className="px-4 py-2.5 text-stone-700">{c.label}</td><td className="px-4 py-2.5">{c.factoryOnlyRight}</td><td className="px-4 py-2.5">{c.singleOnlyRight}</td>
              <td className={`px-4 py-2.5 font-semibold ${c.pValue < 0.05 ? "text-teal-800" : "text-stone-500"}`}>{fmtP(c.pValue)}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <div className="space-y-3 text-sm leading-relaxed text-stone-600">
          <p><strong className="text-stone-900">How to read this.</strong> {cmp.method}</p>
          <p>With {cmp.goldenTotal} cases, a real difference needs at least {cmp.minDiscordantForSignificance} cases going one way to reach p &lt; 0.05. On the strong model factory and single agent never get there.</p>
          <p>On the smaller model, v3 and the single agent are also level under strict scoring: {factoryMini.strictPassed}/28 vs {singleMini.strictPassed}/28, p = {fmtP(strictMini.pValue)}.</p>
          <p className="text-stone-500">“Both models together” reuses the same 28 applications twice, so it is shown for completeness, not as 56 independent cases.</p>
        </div>
      </div>
    </section>

    <section>
      <p className="eyebrow">Where the approaches disagree</p>
      <h2 className="h2 mt-2">{differing.length} of {cmp.goldenTotal} cases split the approaches</h2>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-stone-200 bg-stone-50 text-stone-500"><tr><th className="px-4 py-2.5 font-medium">Case</th>{cmp.approaches.map((a) => <th key={a.id} className="px-2 py-2.5 text-center text-xs font-medium">{a.label}<br /><span className="text-stone-400">{a.model.replace("gpt-", "")}</span></th>)}</tr></thead>
          <tbody>{differing.map((c) => <tr key={c.caseId} className="border-b border-stone-100 last:border-0">
            <td className="max-w-xs px-4 py-2.5"><span className="font-semibold">{c.caseId}</span> <span className="text-stone-500">{c.note}</span></td>
            {cmp.approaches.map((a) => <td key={a.id} className="px-2 py-2.5 text-center">{c.results[a.id] ? <span className="text-teal-700">●</span> : <span className="text-red-400">○</span>}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-stone-500">Lenient scoring. ● correct decision and every expected citation · ○ wrong. Cases not shown were answered correctly by every approach.</p>
    </section>

    <section className="grid gap-4 md:grid-cols-3">
      {[["/trace", "Law → Code", "Pick any clause and see the requirement, the tests and the exact lines of code that implement it."], ["/factory", "Factory & catches", "The 8 stations, their gates, and every mistake the agents made while building this."], ["/review", "Review a permit", "The product: an application goes in, a review letter comes out with every issue citing the law."]].map(([href, t, d]) => <Link key={href} href={href} className="card group p-6 transition hover:border-teal-600"><p className="font-semibold text-stone-900 group-hover:text-teal-800">{t} →</p><p className="mt-2 text-sm leading-relaxed text-stone-600">{d}</p></Link>)}
    </section>
  </div>;
}
