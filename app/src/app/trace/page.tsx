import { getClauses, getCode, getRequirements, getTestResults, getTests, getTrace } from "@/lib/data";
import LawToCode, { type ClauseView } from "./law-to-code";

export default async function TracePage() {
  const [clauses, rows, reqs, tests, results, files] = await Promise.all([getClauses(), getTrace(), getRequirements(), getTests(), getTestResults(), getCode()]);
  const pass = new Map(results.map((r) => [r.testId, r.pass]));
  const file = new Map(files.map((f) => [f.file, f.content]));
  const views: ClauseView[] = rows.filter((r) => r.requirementIds.length).map((row) => {
    const c = clauses.find((x) => x.id === row.clauseId)!;
    return {
      id: c.id, citation: c.citation, text: c.text,
      reqs: row.requirementIds.map((rid) => {
        const r = reqs.find((x) => x.id === rid)!;
        const t = tests.filter((x) => x.requirementId === rid);
        const f = `rules/r${rid.slice(2).toLowerCase()}.ts`;
        return {
          id: r.id, kind: r.kind, summary: r.summary, sourceQuote: r.sourceQuote, logic: r.logic, fields: r.fields, overrides: r.overrides,
          ambiguity: r.ambiguity,
          tests: t.map((x) => ({ id: x.id, kind: x.kind, input: x.input, expectedPass: x.expectedPass, rationale: x.rationale, pass: pass.get(x.id) ?? false })),
          code: { file: f, content: file.get(f) ?? "" },
        };
      }),
    };
  });
  const total = rows.filter((r) => r.status !== "non-operative").length;
  const covered = rows.filter((r) => r.status === "covered").length;
  return <div>
    <p className="eyebrow">Every line of code answers to a line of law</p>
    <h1 className="h1 mt-2">Law → Requirement → Tests → Code</h1>
    <p className="lede mt-3 max-w-3xl">{covered} of {total} operative clauses are implemented. Pick a clause: the exact words it was read from, the logic the agents extracted, the tests a separate agent wrote without seeing code, and the code that passes them.</p>
    <LawToCode clauses={views} />
  </div>;
}
