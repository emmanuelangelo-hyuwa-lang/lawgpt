"use client";

import { useMemo, useState } from "react";
import type { Clause, CodeFile, Requirement, TestCase, TraceRow } from "@/lib/data";

type Props = { clauses: Clause[]; rows: TraceRow[]; requirements: Requirement[]; tests: TestCase[]; files: CodeFile[] };

export default function TraceExplorer({ clauses, rows, requirements, tests, files }: Props) {
  const [selectedClause, setSelectedClause] = useState<string | null>(clauses.find((c) => c.operative)?.id ?? null);
  const [hoveredClause, setHoveredClause] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const activeId = hoveredClause ?? selectedClause;
  const activeRow = rows.find((row) => row.clauseId === activeId);
  const linkedFiles = new Set(activeRow?.code.map((c) => c.file) ?? []);
  const fileToShow = selectedFile && linkedFiles.has(selectedFile) ? selectedFile : activeRow?.code[0]?.file;
  const source = files.find((file) => file.file === fileToShow);
  const linkedRequirements = useMemo(() => requirements.filter((item) => activeRow?.requirementIds.includes(item.id)), [requirements, activeRow]);
  const linkedTests = useMemo(() => tests.filter((item) => activeRow?.testIds.includes(item.id)), [tests, activeRow]);

  function selectFile(file: string) {
    const first = rows.find((row) => row.code.some((c) => c.file === file));
    if (first) setSelectedClause(first.clauseId);
    setSelectedFile(file);
    setHoveredClause(null);
  }

  return <div className="mt-8 grid gap-5 xl:grid-cols-[1fr_1.15fr]">
    <section className="card max-h-[76vh] overflow-y-auto p-5" aria-label="Law clauses"><div className="sticky top-0 z-10 border-b border-slate-100 bg-white pb-4"><h2 className="text-xl font-semibold">Law clauses <span className="text-sm font-normal text-slate-500">({clauses.length})</span></h2><p className="mt-1 text-sm text-slate-500">Hover or click to follow a clause.</p></div><div className="mt-3 space-y-2">{clauses.map((clause) => { const active = clause.id === activeId; return <button key={clause.id} type="button" onMouseEnter={() => setHoveredClause(clause.id)} onMouseLeave={() => setHoveredClause(null)} onClick={() => { setSelectedClause(clause.id); setSelectedFile(null); }} className={`w-full rounded-xl border p-4 text-left transition ${active ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600" : "border-slate-100 hover:border-teal-300"} ${!clause.operative ? "text-slate-400" : "text-slate-800"}`}><span className="text-sm font-bold">{clause.citation}</span>{!clause.operative && <span className="ml-2 text-xs">Non-operative</span>}<p className="mt-2 text-sm leading-relaxed">{clause.text}</p></button>; })}</div></section>
    <section className="card max-h-[76vh] overflow-y-auto p-5" aria-label="Linked requirements tests and code"><div className="sticky top-0 z-10 border-b border-slate-100 bg-white pb-4"><h2 className="text-xl font-semibold">Requirements, tests &amp; rule code</h2><p className="mt-1 text-sm text-slate-500">{clauses.find((c) => c.id === activeId)?.citation ?? "Choose a clause"} · {activeRow?.status ?? "No link"}</p></div>
      {activeRow && <div className="mt-5 space-y-5"><div><h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Linked requirements ({linkedRequirements.length})</h3><div className="mt-2 space-y-2">{linkedRequirements.length ? linkedRequirements.map((item) => <div key={item.id} className="rounded-lg bg-teal-50 p-3 text-sm"><span className="font-bold text-teal-800">{item.id}</span><span className="ml-2 text-slate-700">{item.summary}</span></div>) : <p className="text-sm text-slate-400">No requirements for this clause.</p>}</div></div>
        <div><h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Linked tests ({linkedTests.length})</h3><div className="mt-2 flex max-h-36 flex-wrap gap-2 overflow-y-auto">{linkedTests.length ? linkedTests.map((item) => <span key={item.id} title={item.rationale} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700">{item.id} · {item.kind}</span>) : <p className="text-sm text-slate-400">No tests for this clause.</p>}</div></div>
        <div><h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Rule files ({activeRow.code.length})</h3><div className="mt-2 flex flex-wrap gap-2">{activeRow.code.map((ref) => <button key={ref.file} type="button" onClick={() => setSelectedFile(ref.file)} className={`rounded-md border px-3 py-1.5 font-mono text-xs ${ref.file === fileToShow ? "border-teal-600 bg-teal-50 text-teal-900" : "border-slate-200 hover:border-teal-400"}`}>{ref.file}:{ref.lines[0]}–{ref.lines[1]}</button>)}</div></div>
        {source && <div className="overflow-hidden rounded-xl border border-slate-200"><div className="flex items-center justify-between bg-slate-800 px-4 py-2 font-mono text-xs text-white"><span>{source.file}</span><span>Published source</span></div><pre className="max-h-80 overflow-auto bg-slate-950 p-4 text-xs leading-relaxed text-slate-100"><code>{source.content}</code></pre></div>}
      </div>}
      <div className="mt-8 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-slate-500">Browse code files · click to trace back to law</h3><div className="mt-3 flex max-h-32 flex-wrap gap-2 overflow-y-auto">{files.filter((f) => f.file.startsWith("rules/r") && f.file.endsWith(".ts")).map((file) => <button key={file.file} type="button" onClick={() => selectFile(file.file)} className={`rounded-md px-2 py-1 font-mono text-xs ${linkedFiles.has(file.file) ? "bg-teal-100 text-teal-900" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{file.file}</button>)}</div></div>
    </section>
  </div>;
}
