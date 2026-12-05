"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Clause } from "@/lib/data";
import type { ReviewState } from "./actions";
import { submitCorrection } from "../feedback/actions";

type Draft = Extract<ReviewState, { ok: true }>;

export default function CorrectionForm({ draft, clauses }: { draft: Draft; clauses: Clause[] }) {
  const [state, action, pending] = useActionState(submitCorrection.bind(null, draft.application, draft.runId), null);
  const [expected, setExpected] = useState(draft.decision);
  const citations = [...new Set(clauses.map(c => c.citation))];
  const original = draft.issues.map(i => i.citation);
  if (state && "receipt" in state) {
    const { eventId, version, hash, runId } = state.receipt;
    return <section className="notice" role="status">
      <h3>Submitted, needs a second reviewer</h3>
      <p>Record <code>{eventId.slice(0, 8)}</code> · Law {version} · <code>{hash.slice(7, 19)}</code></p>
      <p>Run <code>{runId}</code></p><Link href="/feedback">Open staff feedback</Link>
    </section>;
  }
  return <details className="correction">
    <summary>This review is wrong</summary>
    <form action={action} className="feedback-form">
      <label>Clause this correction concerns
        <select name="clause" required defaultValue={clauses.find(c => c.citation === original[0])?.id ?? ""}>
          <option value="" disabled>Select a clause</option>
          {clauses.map(c => <option value={c.id} key={c.id}>{c.citation} · {c.text.slice(0, 70)}</option>)}
        </select>
      </label>
      <label>Expected decision<select name="expected" value={expected} onChange={e => setExpected(e.target.value as Draft["decision"])}>
        <option value="approved">Approved</option><option value="corrections_needed">Corrections needed</option>
      </select></label>
      {expected === "corrections_needed" && <fieldset><legend>Expected issue citations</legend>
        <div className="citation-options">{citations.map(c => <label key={c}>
          <input type="checkbox" name="citations" value={c} defaultChecked={original.includes(c)} /> {c}
        </label>)}</div></fieldset>}
      <label>Reason<textarea name="reason" required maxLength={4000} rows={2} /></label>
      <label>Reviewer label (role or initials)<input name="reviewer" required maxLength={80} /></label>
      <p>Use application facts only. Omit applicant names and identifying details.</p>
      {state && "error" in state && <p role="alert">{state.error}</p>}
      <button className="button-primary" disabled={pending}>{pending ? "Submitting…" : "Submit correction"}</button>
    </form>
  </details>;
}
