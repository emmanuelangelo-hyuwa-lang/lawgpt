"use client";

import { useActionState, useEffect, useState } from "react";
import type { Clause } from "@/lib/data";
import { submitReview, type ReviewState } from "./actions";

import Link from "next/link";
import CorrectionForm from "./correction-form";

type Field = { name: string; label: string; type: string; help: string; unit?: string; options?: string[] };
type Sample = { id: string; name: string; note: string; input: Record<string, string | number | boolean> };
type Done = Extract<NonNullable<ReviewState>, { ok: true }>;
type Saved = Done & { id: string; savedAt: string; signedBy: string; staffDecision: "agree" | "override"; notes: string; verified: string[] };

const KEY = "codebook.reviews.v1";
const load = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

export default function ReviewForm({ fields, samples, clauses }: { fields: Field[]; samples: Sample[]; clauses: Clause[] }) {
  const [values, setValues] = useState<Record<string, string | number | boolean>>(samples[0].input);
  const [sampleId, setSampleId] = useState(samples[0].id);
  const [state, formAction, pending] = useActionState(submitReview, null);
  const [storageError, setStorageError] = useState("");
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
  const currentDraft = state?.ok && fields.every(field => String(values[field.name]) === String(state.application[field.name])) ? state : null;
  const result = viewing ?? currentDraft;

  function update(name: string, value: string | number | boolean) { setValues((current) => ({ ...current, [name]: value })); setSampleId(""); }
  async function copyLetter(text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }
    catch { setStorageError("Clipboard unavailable. Select and copy the letter text."); }
  }
  function signAndSave() {
    if (!state?.ok || !signedBy.trim()) return;
    const entry: Saved = { ...state, id: crypto.randomUUID(), savedAt: new Date().toISOString(), signedBy: signedBy.trim(), staffDecision, notes: notes.trim(), verified };
    const next = [entry, ...load()];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { setStorageError("This browser could not save the review."); return; }
    setSaved(next);
    setViewing(entry);
  }
  function remove(id: string) { const next = load().filter((s) => s.id !== id); localStorage.setItem(KEY, JSON.stringify(next)); setSaved(next); if (viewing?.id === id) setViewing(null); }
  const signedLetter = (s: Saved) => `${s.letter}\n\nStaff review: ${s.staffDecision === "agree" ? "agrees with the draft decision" : "overrides the draft decision"}. Verified by staff: ${s.verified.length}/${s.verify.length} listed items.${s.notes ? `\nNotes: ${s.notes}` : ""}\nSigned: ${s.signedBy}, ${new Date(s.savedAt).toLocaleString()}`;


  return <div className="review-grid">
    <form action={formAction} noValidate className="application-panel">
      <h2 className="h2">Application facts</h2>
      <fieldset className="sample-list"><legend>Sample applications</legend>
        {samples.map(sample => <button type="button" key={sample.id}
          aria-pressed={sampleId === sample.id}
          onClick={() => { setValues(sample.input); setSampleId(sample.id); setViewing(null); }}>
          {sample.name}
        </button>)}
      </fieldset>
      <p className="sample-note">{samples.find(sample => sample.id === sampleId)?.note ?? "Custom application"}</p>
      {Object.keys(errors).length > 0 && <p role="alert">Check the fields marked below and submit again.</p>}
      <details className="facts" open={Object.keys(errors).length > 0 || undefined}>
        <summary>Edit application facts ({fields.length})</summary>
        {fields.map(field => <div className="fact" key={field.name}>
          <label htmlFor={field.name}>{field.label}{field.unit && ` (${field.unit})`}</label>
          <p id={`help-${field.name}`}>{field.help}</p>
          {field.type === "boolean" ? <input id={field.name} name={field.name} type="checkbox"
            aria-describedby={`help-${field.name}`} checked={Boolean(values[field.name])}
            onChange={e => update(field.name, e.target.checked)} /> :
            field.options ? <select id={field.name} name={field.name} aria-describedby={`help-${field.name}`}
              value={String(values[field.name] ?? "")} onChange={e => update(field.name, e.target.value)}>
              {field.options.map(o => <option key={o} value={o}>{o.replaceAll("_", " ")}</option>)}
            </select> : <input id={field.name} name={field.name} aria-invalid={Boolean(errors[field.name])}
              aria-describedby={`help-${field.name}`} type={field.type === "string" ? "text" : "number"}
              min={0} step={field.type === "integer" ? "1" : "any"} required
              value={String(values[field.name] ?? "")} onChange={e => update(field.name, e.target.value)} />}
          {errors[field.name] && <p role="alert">{errors[field.name]}</p>}
        </div>)}
      </details>
      <button className="button-primary" disabled={pending}>{pending ? "Reviewing…" : "Review application →"}</button>
    </form>

    <div className="review-document">
      <div className="flex justify-between gap-3"><h2 className="h2">{viewing ? "Saved review" : "Draft review"}</h2>
        {viewing && <button onClick={() => setViewing(null)} className="link-button">Back to draft</button>}
      </div>
      <p role="status" className="sr-only">{pending ? "Reviewing application" : result?.decision.replaceAll("_", " ")}</p>
      {result ? <>
        <div className={result.decision === "approved" ? "decision pass" : "decision verify"}>
          <strong>{result.decision === "approved" ? "Approved" : "Corrections needed"}</strong>
          <span>{result.issues.length} {result.issues.length === 1 ? "issue" : "issues"} in the automated checks</span>
        </div>
        {result.issues.length > 0 && <ol className="issue-list">{result.issues.map((issue,index) =>
          <li key={issue.requirementId}><strong>{index + 1}.</strong><div>{issue.reason}
            <Link href={`/trace?req=${encodeURIComponent(issue.requirementId)}`}>
              Trace {issue.requirementId} · {issue.citation}
            </Link></div></li>)}</ol>}
        <details className="checklist"><summary>Staff must verify ({result.verify.length})</summary>
          <p>Tick each item you have checked. These requirements depend on facts outside the form.</p>
          {result.verify.map(v => <label className="verify-row" key={v.requirementId}>
            <input type="checkbox" disabled={Boolean(viewing)} checked={(viewing?.verified ?? verified).includes(v.requirementId)}
              onChange={e => setVerified(current => e.target.checked ? [...current, v.requirementId] : current.filter(id => id !== v.requirementId))} />
            <span><code>{v.citation}</code> {v.summary}</span>
          </label>)}
        </details>
        <div className="letter-heading"><h3>{viewing ? "Signed letter" : "Draft letter"}</h3>
          <button className="link-button" onClick={() => copyLetter(viewing ? signedLetter(viewing) : result.letter)}>{copied ? "Copied" : "Copy letter"}</button>
        </div>
        <details className="letter"><summary>Read the full letter</summary>
          <pre>{viewing ? signedLetter(viewing) : result.letter}</pre>
        </details>
        {!viewing && <>
          <CorrectionForm key={JSON.stringify(result.application)} draft={result} clauses={clauses} />
          <details className="signoff"><summary>Staff sign-off</summary>
            <div className="feedback-form">
              <label>Reviewer initials or role<input value={signedBy} onChange={e => setSignedBy(e.target.value)} /></label>
              <label>Staff decision<select value={staffDecision} onChange={e => setStaffDecision(e.target.value as Saved["staffDecision"])}>
                <option value="agree">Agree with draft decision</option><option value="override">Override draft decision</option>
              </select></label>
              <label>{staffDecision === "override" ? "Reason for overriding (required)" : "Notes (optional)"}
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} /></label>
              <button type="button" className="button-primary" onClick={signAndSave} disabled={!signedBy.trim() || (staffDecision === "override" && !notes.trim())}>Sign and save review</button>
              <p>Signed reviews are saved in this browser.</p>
            </div>
          </details>
        </>}
      </> : <p>Select Review application to draft a cited letter from the current facts.</p>}
      {storageError && <p role="alert">{storageError}</p>}
      <details className="saved"><summary>Saved reviews ({saved.length})</summary>
        {saved.length ? <ul>{saved.map(s => <li key={s.id}>
          <button className="link-button" onClick={() => setViewing(s)}>
            {s.signedBy} · {new Date(s.savedAt).toLocaleString()} · {s.decision.replaceAll("_", " ")}{s.staffDecision === "override" ? " · overridden" : ""}
          </button> <button className="link-button" onClick={() => remove(s.id)}>Remove</button>
        </li>)}</ul> : <p>Signed reviews appear here.</p>}
      </details>
    </div>
  </div>;
}
