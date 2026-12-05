import { getClauses, getCode, getRequirements, getTests, getTrace } from "@/lib/data";
import TraceExplorer from "./trace-explorer";

export default async function TracePage() {
  const [clauses, rows, requirements, tests, files] = await Promise.all([getClauses(), getTrace(), getRequirements(), getTests(), getCode()]);
  return <div><p className="eyebrow">End to end provenance</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900">Trace law to code</h1><p className="mt-3 max-w-3xl text-lg text-slate-600">Select a clause or rule file to see the requirements, tests, and source that connect them.</p><TraceExplorer clauses={clauses} rows={rows} requirements={requirements} tests={tests} files={files} /></div>;
}
