"use client";
import { useState, type ReactNode } from "react";

type T = { id: string; kind: string; input: Record<string, unknown>; expectedPass: boolean; rationale: string; pass: boolean };
type R = {
  id: string; kind: string; summary: string; sourceQuote: string; logic: string; fields: string[]; overrides: string[];
  ambiguity: { flagged: boolean; question: string | null; resolution: string | null; resolvedBy: string | null };
  tests: T[]; code: { file: string; content: string };
};
export type ClauseView = { id: string; citation: string; text: string; reqs: R[] };

function Quote({ text, quotes }: { text: string; quotes: string[] }) {
  // Highlight each quoted span inside the clause text.
  const spans: [number, number][] = [];
  for (const q of quotes) { const i = text.indexOf(q); if (i >= 0) spans.push([i, i + q.length]); }
  spans.sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = []; let at = 0;
  spans.forEach(([s, e], k) => { if (s < at) return; out.push(text.slice(at, s)); out.push(<mark key={k} className="rounded bg-amber-100 px-0.5 text-stone-900">{text.slice(s, e)}</mark>); at = e; });
  out.push(text.slice(at));
  return <p className="text-lg leading-relaxed text-stone-700">{out}</p>;
}

function Code({ content, fields, id }: { content: string; fields: string[]; id: string }) {
  const lines = content.replace(/\n$/, "").split("\n");
  const hot = (l: string) => l.includes(`@implements ${id}`) || /const (applies|pass) =/.test(l) || fields.some((f) => l.includes(f)) || /app\.\w+/.test(l);
  return <pre className="mono overflow-x-auto rounded-lg bg-stone-900 py-3 text-[13px] leading-6 text-stone-300">
    {lines.map((l, i) => <div key={i} className={`flex px-3 ${hot(l) ? "bg-teal-900/50 text-white" : ""}`}><span className="w-8 shrink-0 select-none text-right text-stone-500">{i + 1}</span><span className="pl-4">{l || " "}</span></div>)}
  </pre>;
}

const fmt = (v: unknown) => (typeof v === "string" ? `"${v}"` : String(v));

export default function LawToCode({ clauses }: { clauses: ClauseView[] }) {
  const start = clauses.findIndex((c) => c.reqs.some((r) => r.ambiguity.resolvedBy === "human")) ;
  const [sel, setSel] = useState(start >= 0 ? start : clauses.findIndex((c) => c.reqs.some((r) => r.kind === "threshold")));
  const [ri, setRi] = useState(start >= 0 ? Math.max(0, clauses[start].reqs.findIndex((r) => r.ambiguity.resolvedBy === "human")) : 0);
  const c = clauses[Math.max(0, sel)];
  const r = c.reqs[Math.min(ri, c.reqs.length - 1)];
  const passing = r.tests.filter((t) => t.pass).length;

  return <div className="mt-10 grid gap-8 lg:grid-cols-[220px_1fr]">
    <nav className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
      <p className="eyebrow mb-2">Clauses</p>
      <ul className="space-y-0.5">{clauses.map((x, i) => {
        const flag = x.reqs.some((y) => y.ambiguity.flagged);
        return <li key={x.id}><button onClick={() => { setSel(i); setRi(0); }} className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm ${i === sel ? "bg-teal-800 text-white" : "text-stone-700 hover:bg-stone-100"}`}>
          <span className="mono">{x.citation.replace("§23.22.170", "")}</span>
          <span className={`text-xs ${i === sel ? "text-teal-100" : "text-stone-400"}`}>{flag ? "? " : ""}{x.reqs.length}R</span>
        </button></li>;
      })}</ul>
      <p className="mt-3 text-xs text-stone-500">? = contains a term the law never defines</p>
    </nav>

    <div className="min-w-0 space-y-6">
      <section className="card p-6">
        <p className="eyebrow">1 · The law <span className="mono normal-case tracking-normal text-stone-500">{c.citation}</span></p>
        <div className="mt-3"><Quote text={c.text} quotes={c.reqs.map((y) => y.sourceQuote)} /></div>
        {c.reqs.length > 1 && <div className="mt-5 flex flex-wrap gap-2">{c.reqs.map((y, i) => <button key={y.id} onClick={() => setRi(i)} className={`rounded-full border px-3 py-1 text-sm ${y.id === r.id ? "border-teal-700 bg-teal-50 text-teal-900" : "border-stone-200 text-stone-600 hover:border-stone-400"}`}><span className="mono">{y.id}</span> · {y.kind}</button>)}</div>}
      </section>

      <section className="card p-6">
        <p className="eyebrow">2 · Requirement <span className="mono normal-case tracking-normal text-stone-500">{r.id} · {r.kind}</span></p>
        <p className="mt-3 text-stone-800">{r.summary}</p>
        <p className="mt-2 text-sm text-stone-500">Read from: <mark className="rounded bg-amber-100 px-1 text-stone-800">“{r.sourceQuote}”</mark></p>
        <div className="mono mt-4 rounded-lg bg-stone-100 px-4 py-3 text-[15px] text-stone-900">{r.logic}</div>
        {r.ambiguity.resolvedBy === "human" && <p className="mt-2 text-sm text-stone-600">The extractor could not decide this from the law alone and flagged it. The logic above was rewritten from the staff answer below; the tests and code implement it.</p>}
        {r.logic.trim() === "true" && r.kind !== "definition" && r.kind !== "exception" && <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">No application field can fail this requirement (it points to another law, or the form has no field for it). The copilot never counts it as met: it lists it for staff to verify.</p>}
        {r.overrides.length > 0 && <p className="mt-2 text-sm text-stone-600">Exception: when this holds it overrides <span className="mono">{r.overrides.slice(0, 6).join(", ")}{r.overrides.length > 6 ? ` +${r.overrides.length - 6}` : ""}</span></p>}
        {r.ambiguity.flagged && <div className={`mt-4 rounded-lg border p-4 text-sm ${r.ambiguity.resolvedBy === "human" ? "border-teal-200 bg-teal-50" : "border-amber-200 bg-amber-50"}`}>
          <p className="font-semibold text-stone-900">Undefined term flagged to a human</p>
          <p className="mt-1 text-stone-700">{r.ambiguity.question}</p>
          <p className="mt-2 text-stone-700"><span className="font-semibold">{r.ambiguity.resolvedBy === "human" ? "Answered by staff: " : "Conservative default (until staff answer): "}</span>{r.ambiguity.resolution}</p>
        </div>}
      </section>

      <section className="card p-6">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">3 · Tests, written without seeing the code</p>
          <p className="text-sm font-semibold text-teal-800">{passing}/{r.tests.length} passing</p>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-stone-500"><tr><th className="py-1.5 pr-3 font-medium">Test</th><th className="py-1.5 pr-3 font-medium">Application input</th><th className="py-1.5 pr-3 font-medium">Expect</th><th className="py-1.5 font-medium"></th></tr></thead>
            <tbody>{r.tests.map((t) => <tr key={t.id} className="border-t border-stone-100 align-top" title={t.rationale}>
              <td className="mono py-1.5 pr-3 text-stone-500">{t.id}<br /><span className="text-xs">{t.kind}</span></td>
              <td className="mono py-1.5 pr-3 text-[13px]">{Object.entries(t.input).map(([k, v]) => `${k} = ${fmt(v)}`).join(", ") || "(empty application)"}</td>
              <td className="py-1.5 pr-3">{t.expectedPass ? "meets" : "violates"}</td>
              <td className="py-1.5">{t.pass ? <span className="text-teal-700">✓</span> : <span className="text-red-500">✗</span>}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="card p-6">
        <p className="eyebrow">4 · Code, written without seeing the tests <span className="mono normal-case tracking-normal text-stone-500">{r.code.file}</span></p>
        <p className="mt-2 mb-3 text-sm text-stone-500">Highlighted: the trace tag and the lines that use the application fields it reads.</p>
        <Code content={r.code.content} fields={r.fields} id={r.id} />
      </section>
    </div>
  </div>;
}
