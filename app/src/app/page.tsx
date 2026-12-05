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
  const human = cmp.comparisons.find((c) => c.a === "factory-v1-sol" && c.b === "factory-nohuman-sol")!;
  const strictSol = cmp.comparisons.find((c) => c.label.startsWith("Strict scoring") && c.a === "factory-v3-sol" && c.b === "single-sol")!;
  const strictMini = cmp.comparisons.find((c) => c.label.startsWith("Strict scoring") && c.a === "factory-v3-mini" && c.b === "single-mini")!;
  const singleMini = get("single-mini"), factoryMini = get("factory-v3-mini"), v2Mini = get("factory-v2-mini"), v2Sol = get("factory-v2-sol");
  const fixMini = cmp.comparisons.find((c) => c.a === "factory-v3-mini" && c.b === "factory-v2-mini")!;
  const differing = cmp.perCase.filter((c) => new Set(Object.values(c.results)).size > 1);

  const pValue = (p: number) => p < 0.001 ? "p < 0.001" : `p = ${fmtP(p)}`;
  return <div className="report">
    <header className="page-title">
      <div><h1 className="h1">Permit review results</h1>
        <p className="lede">Two approaches to the same {cmp.goldenTotal} human-written applications under Alhambra’s home occupation ordinance.</p></div>
      <Link href="/review" className="button-primary">Review a permit <span aria-hidden="true">→</span></Link>
    </header>
    <div className="findings">
      <section><h2 className="h2">Decisions and citations</h2>
        <p>Strict scoring requires the right decision, every expected citation and no unrelated citations.</p>
        <div className="scroll-table"><table className="ledger"><caption className="sr-only">Strict scores by model and exact paired McNemar p-values</caption>
          <thead><tr><th>Model</th><th>Single agent</th><th>Factory v3</th><th>Paired test</th></tr></thead>
          <tbody>{([[single, factory, strictSol], [singleMini, factoryMini, strictMini]] as const).map(([baseline,run,c]) =>
            <tr key={run.id}><th scope="row">{run.model}</th><td>{baseline.strictPassed}/{baseline.total}</td><td><strong>{run.strictPassed}/{run.total}</strong></td><td>{pValue(c.pValue)}</td></tr>)}</tbody>
        </table></div>
        <p><strong>Neither model showed a significant accuracy difference.</strong> The team used failures on these cases to develop v3. A fresh set is needed to measure performance on unseen applications.</p>
      </section>
      <aside className="finding"><h2>One staff answer changed {human.factoryOnlyRight} cases</h2>
        <p className="metric">{noHuman.passed}<span aria-label="to"> → </span>{v1.passed}<small> / {cmp.goldenTotal}</small></p>
        <p>Cases passing under lenient scoring, before and after staff clarified hazardous-material storage. {human.singleOnlyRight} cases regressed ({pValue(human.pValue)}).</p>
        <Link href="/trace?req=R-30">Read the staff answer for R-30 →</Link>
      </aside>
    </div>
    <section><h2 className="h2">What staff can audit</h2>
      <dl className="totals">{[
        [`${summary.totals.testsPassing}/${summary.totals.tests}`, "generated tests passing"],
        [`${factory.process.tracedClausePct}%`, "operative clauses traced"],
        [factory.process.ambiguitiesFlagged, "interpretations flagged"],
        [staffChecks, "requirements for staff to verify"],
      ].map(([n,label]) => <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
      <p>The independent reviewer corrected {factory.process.requirementCorrections} requirements before code generation. Each requirement links to the source clause, tests and implementation. <Link href="/factory#corrections">Inspect the corrections →</Link></p>
    </section>
    <section><h2 className="h2">Changes between factory versions</h2>
      <p>On {factoryMini.model}, strict scores rose from {v2Mini.strictPassed} to {factoryMini.strictPassed} of {cmp.goldenTotal}. In the paired comparison, {fixMini.factoryOnlyRight} cases improved and {fixMini.singleOnlyRight} regressed ({pValue(fixMini.pValue)}). On {factory.model}, the score moved from {v2Sol.strictPassed} to {factory.strictPassed}.</p>
      <p>The v3 reviewer could read related exceptions and every cited clause. Staff answers also changed the logic used to write tests and code. The development-set caveat applies to both comparisons.</p>
    </section>
    <section><h2 className="h2">All evaluated approaches</h2><p>Lenient scores with Wilson 95% intervals. Strict counts appear beside each score.</p>
      <div className="accuracy"><AccuracyChart approaches={cmp.approaches} /></div>
      <details className="report-detail"><summary>Paired comparisons and scoring method</summary><p>{cmp.method}</p>
        <div className="scroll-table"><table className="ledger"><thead><tr><th>Comparison (A vs B)</th><th>Only A right</th><th>Only B right</th><th>Exact p</th></tr></thead>
          <tbody>{cmp.comparisons.map(c => <tr key={c.label}><th scope="row">{c.label}</th><td>{c.factoryOnlyRight}</td><td>{c.singleOnlyRight}</td><td>{fmtP(c.pValue)}</td></tr>)}</tbody>
        </table></div><p>At least {cmp.minDiscordantForSignificance} discordant cases all going one way are needed for p &lt; 0.05. The pooled row counts the same applications on both models.</p>
      </details>
      <details className="report-detail"><summary>Applications where the approaches differ ({differing.length})</summary>
        <div className="scroll-table"><table className="ledger"><caption>Lenient outcomes by application</caption><thead><tr><th>Case</th>{cmp.approaches.map(a => <th key={a.id}>{a.label}<br/>{a.model}</th>)}</tr></thead>
          <tbody>{differing.map(c => <tr key={c.caseId}><th scope="row">{c.caseId} · {c.note}</th>{cmp.approaches.map(a => <td key={a.id}>{c.results[a.id] ? "Pass" : "Miss"}</td>)}</tr>)}</tbody></table></div>
      </details>
    </section>
  </div>;
}
