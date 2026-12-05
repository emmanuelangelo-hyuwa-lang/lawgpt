"use client";

import { useActionState, useEffect, useState } from "react";
import type { Clause } from "@/lib/data";
import { submitReview, type ReviewState } from "./actions";

import CorrectionForm from "./correction-form";

type Field = { name: string; label: string; type: string; help: string; unit?: string; options?: string[] };
type Sample = { id: string; note: string; input: Record<string, string | number | boolean> };
type Done = Extract<NonNullable<ReviewState>, { ok: true }>;
type Saved = Done & { id: string; savedAt: string; signedBy: string; staffDecision: "agree" | "override"; notes: string; verified: string[] };

const KEY = "codebook.reviews.v1";
const load = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

export default function ReviewForm({ fields, samples, clauses }: { fields: Field[]; samples: Sample[]; clauses: Clause[] }) {
  const [values, setValues] = useState<Record<string, string | number | boolean>>(samples[0].input);
  const [sampleId, setSampleId] = useState(samples[0].id);
  const [state, formAction, pending] = useActionState(submitReview, null);
  const [openCitation, setOpenCitation] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [viewing, setViewing] = useState<Saved | null>(null);
  const [signedBy, setSignedBy] = useState("");
  const [staffDecision, setStaffDecision] = useState<"agree" | "override">("agree");
  const [notes, setNotes] = useState("");
  const [verified, setVerified] = useState<string[]>([]);

  useEffect(() => setSaved(load()), []);
  useEffect(() => { setViewing(null); setVerified([]); setNotes(""); setStaffDecision("agree"); }, [state]);

  const errors = state && !state.ok ? state.errors : {};
  const result: Done | Saved | null = viewing ?? (state?.ok ? state : null);

  function update(name: string, value: string | number | boolean) { setValues((current) => ({ ...current, [name]: value })); setSampleId(""); }
  async function copyLetter(text: string) { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }
  function signAndSave() {
    if (!state?.ok || !signedBy.trim()) return;
    const entry: Saved = { ...state, id: crypto.randomUUID(), savedAt: new Date().toISOString(), signedBy: signedBy.trim(), staffDecision, notes: notes.trim(), verified };
    const next = [entry, ...load()];
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(next);
    setViewing(entry);
  }
  function remove(id: string) { const next = load().filter((s) => s.id !== id); localStorage.setItem(KEY, JSON.stringify(next)); setSaved(next); if (viewing?.id === id) setViewing(null); }
  const signedLetter = (s: Saved) => `${s.letter}\n\nStaff review: ${s.staffDecision === "agree" ? "agrees with the draft decision" : "overrides the draft decision"}. Verified by staff: ${s.verified.length}/${s.verify.length} listed items.${s.notes ? `\nNotes: ${s.notes}` : ""}\nSigned: ${s.signedBy}, ${new Date(s.savedAt).toLocaleString()}`;

  return <div className="mt-8 grid items-start gap-6 xl:grid-cols-[1.15fr_0.85fr]">
    <form action={formAction} className="card p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">Application facts</h2><p className="mt-1 text-sm text-stone-500">Load a verified sample, then edit any field.</p></div><div className="flex gap-2">{samples.map((sample, index) => <button key={sample.id} type="button" onClick={() => { setValues(sample.input); setSampleId(sample.id); }} title={sample.note} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${sampleId === sample.id ? "border-teal-700 bg-teal-50 text-teal-900" : "border-stone-200 hover:border-teal-500"}`}>Sample {index + 1}</button>)}</div></div><div className="mt-2 text-xs text-stone-500">{samples.find((sample) => sample.id === sampleId)?.note ?? "Custom application"}</div>
      {Object.keys(errors).length > 0 && <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">The server rejected {Object.keys(errors).length} field{Object.keys(errors).length > 1 ? "s" : ""}; nothing was reviewed. Fix the fields marked below.</div>}
      <div className="mt-6 grid gap-4 md:grid-cols-2">{fields.map((field) => <label key={field.name} className={`block rounded-xl border p-4 ${errors[field.name] ? "border-red-300 bg-red-50" : "border-stone-100 bg-stone-50"}`}><span className="block text-sm font-semibold leading-snug text-stone-800">{field.label}</span><span className="mt-1 block text-xs leading-relaxed text-stone-500">{field.help}</span>{field.type === "boolean" ? <span className="mt-3 flex items-center gap-2"><input name={field.name} type="checkbox" checked={Boolean(values[field.name])} onChange={(event) => update(field.name, event.target.checked)} className="h-5 w-5 accent-teal-700" /><span className="text-sm">Yes</span></span> : field.options ? <select name={field.name} value={String(values[field.name] ?? "")} onChange={(event) => update(field.name, event.target.value)} className="mt-3 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none">{field.options.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}</select> : <div className="mt-3 flex items-center gap-2"><input name={field.name} type={field.type === "integer" || field.type === "number" ? "number" : "text"} step={field.type === "integer" ? "1" : "any"} min={field.type === "integer" || field.type === "number" ? "0" : undefined} required value={String(values[field.name] ?? "")} onChange={(event) => update(field.name, event.target.value)} className="min-w-0 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none" />{field.unit && <span className="text-xs text-stone-500">{field.unit}</span>}</div>}{errors[field.name] && <span className="mt-2 block text-xs font-semibold text-red-700">{errors[field.name]}</span>}</label>)}</div>
      <button type="submit" disabled={pending} className="button-primary mt-6 w-full disabled:opacity-60">{pending ? "Reviewing…" : "Review application →"}</button>
    </form>

    <div className="space-y-6 xl:sticky xl:top-20">
      <aside className="card p-6">
        <div className="flex items-baseline justify-between"><p className="eyebrow">{viewing ? "Saved review" : "Draft review"}</p>{viewing && <button type="button" onClick={() => setViewing(null)} className="text-sm text-teal-700 underline">back to draft</button>}</div>
        {result ? <>
          <div className={`mt-3 inline-block rounded-xl px-4 py-2 text-2xl font-bold ${result.decision === "approved" ? "bg-teal-50 text-teal-800" : "bg-amber-50 text-amber-900"}`}>{result.decision === "approved" ? "Approved" : "Corrections needed"}</div>
          <h2 className="mt-6 text-lg font-semibold">Issues ({result.issues.length})</h2>
          {result.issues.length ? <ol className="mt-3 space-y-3">{result.issues.map((issue, index) => { const key = `${issue.requirementId}-${index}`; const matching = clauses.filter((clause) => clause.citation === issue.citation); return <li key={key} className="rounded-lg border border-stone-200 p-4 text-sm"><span className="font-semibold">{index + 1}. {issue.reason}</span><button type="button" onClick={() => setOpenCitation(openCitation === key ? null : key)} className="mt-2 block font-bold text-teal-700 underline underline-offset-2">{issue.citation} · view law</button>{openCitation === key && <div className="mt-3 space-y-2 border-l-2 border-teal-600 pl-3 text-stone-600">{matching.length ? matching.map((clause) => <p key={clause.id}>{clause.text}</p>) : <p>Clause text unavailable in this run.</p>}</div>}</li>; })}</ol> : <p className="mt-2 text-sm text-stone-500">No issues found by the rules that can be checked automatically.</p>}
          {!viewing && <CorrectionForm key={JSON.stringify(result.application)} draft={result} clauses={clauses} />}
          <h2 className="mt-6 text-lg font-semibold">Staff must verify ({result.verify.length})</h2>
          <p className="mt-1 text-sm text-stone-500">No application field can fail these, so the rules never decide them. Tick each one you have checked.</p>
          <ul className="mt-3 space-y-1.5 text-sm">{result.verify.map((v) => { const isSaved = "signedBy" in result; const ticked = isSaved ? (result as Saved).verified.includes(v.requirementId) : verified.includes(v.requirementId); return <li key={v.requirementId}><label className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"><input type="checkbox" disabled={isSaved} checked={ticked} onChange={(e) => setVerified((cur) => e.target.checked ? [...cur, v.requirementId] : cur.filter((x) => x !== v.requirementId))} className="mt-0.5 accent-teal-700" /><span><span className="font-semibold text-amber-900">{v.citation}</span> <span className="text-stone-700">{v.summary}</span></span></label></li>; })}</ul>

          {!viewing && <div className="mt-6 rounded-xl border border-stone-200 p-4">
            <h2 className="font-semibold">Staff sign-off</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input value={signedBy} onChange={(e) => setSignedBy(e.target.value)} placeholder="Reviewer name" className="rounded-lg border border-stone-300 px-3 py-2 text-sm" />
              <select value={staffDecision} onChange={(e) => setStaffDecision(e.target.value as "agree" | "override")} className="rounded-lg border border-stone-300 px-3 py-2 text-sm"><option value="agree">Agree with draft decision</option><option value="override">Override draft decision</option></select>
            </div>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={staffDecision === "override" ? "Reason for overriding (required)" : "Notes (optional)"} rows={2} className="mt-3 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" />
            <button type="button" onClick={signAndSave} disabled={!signedBy.trim() || (staffDecision === "override" && !notes.trim())} className="button-primary mt-3 w-full disabled:opacity-50">Sign and save review</button>
            <p className="mt-2 text-xs text-stone-500">Saved in this browser only. A city deployment would store signed reviews in its case system.</p>
          </div>}

          <div className="mt-6 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{viewing ? "Signed letter" : "Draft letter"}</h2><button type="button" onClick={() => copyLetter(viewing ? signedLetter(viewing) : result.letter)} className="button-secondary text-sm">{copied ? "Copied" : "Copy letter"}</button></div>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-5 font-mono text-sm leading-relaxed text-stone-800">{viewing ? signedLetter(viewing) : result.letter}</pre>
        </> : <p className="mt-4 text-stone-500">Submit an application to draft a cited review letter.</p>}
      </aside>

      <aside className="card p-6">
        <p className="eyebrow">Saved reviews ({saved.length})</p>
        {saved.length ? <ul className="mt-3 divide-y divide-stone-100 text-sm">{saved.map((s) => <li key={s.id} className="flex items-center justify-between gap-3 py-2">
          <button type="button" onClick={() => setViewing(s)} className="text-left"><span className={`font-semibold ${s.decision === "approved" ? "text-teal-800" : "text-amber-900"}`}>{s.decision === "approved" ? "Approved" : "Corrections needed"}</span>{s.staffDecision === "override" && <span className="ml-1 text-red-700">· overridden</span>}<br /><span className="text-stone-500">{s.signedBy} · {new Date(s.savedAt).toLocaleString()} · {s.verified.length}/{s.verify.length} verified</span></button>
          <button type="button" onClick={() => remove(s.id)} className="text-xs text-stone-400 hover:text-red-600">remove</button>
        </li>)}</ul> : <p className="mt-2 text-sm text-stone-500">Signed reviews appear here.</p>}
      </aside>
    </div>
  </div>;
}
