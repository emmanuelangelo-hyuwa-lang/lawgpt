import Link from "next/link";
import { feedbackMessage, feedbackRecords } from "@/lib/reviewer-memory";
import DecisionForm from "./decision-form";

export const dynamic = "force-dynamic";
const describe = (v: { decision: string; citations: string[] }) =>
  [v.decision === "approved" ? "Approved" : "Corrections needed", ...v.citations].join(" · ");

export default function FeedbackPage() {
  let records: ReturnType<typeof feedbackRecords>;
  try { records = feedbackRecords(); } catch (error) {
    return <section><h1 className="h1">Staff feedback</h1><p role="alert">{feedbackMessage(error)}</p></section>;
  }
  return <section className="reading">
    <h1 className="h1">Staff feedback</h1>
    <p className="lede">Review proposed corrections and staff interpretations. A second reviewer decides each submission.</p>
    {records.length === 0 && <div className="notice"><h2>No feedback submitted</h2><p>Open a draft permit review and select “This review is wrong” to record a correction.</p></div>}
    {records.map(({ submission: s, status, decisions, candidate }) => <article key={s.eventId} className="feedback-record">
      <p className="meta">{s.eventId.slice(0, 8)} · {s.law.version} · {s.law.hash.slice(7, 19)} · {s.runId}</p>
      <h2>{s.type === "permit_correction" ? "Permit correction" : "Ambiguity answer"} · {s.citation}</h2>
      <p><strong>{status === "submitted" ? "Submitted, needs a second reviewer" : status}</strong> · Submitted by {s.reviewer}</p>
      <blockquote>{s.sourceQuote}</blockquote><p>{s.comment}</p>
      {s.type === "permit_correction" ? <>
        <p><strong>Original draft</strong> · {describe(s.original)}</p><p><strong>Expected</strong> · {describe(s.expected)}</p>
        <details><summary>Reviewed application facts</summary><pre>{JSON.stringify(s.application, null, 2)}</pre></details>
      </> : <p><strong>Proposed answer</strong> · {s.proposedAnswer}</p>}
      {decisions.map(d => <p key={d.eventId}>{d.action} · {d.reviewer} · {d.comment}</p>)}
      {status === "submitted" && <DecisionForm id={s.eventId} />}
      {candidate && <details><summary>Candidate test case</summary><p>A person must accept this candidate before it joins the golden set.</p><pre>{JSON.stringify(candidate, null, 2)}</pre></details>}
    </article>)}
    <Link className="next-link" href="/review">Review a permit →</Link>
  </section>;
}
