"use client";
import { useActionState } from "react";
import Link from "next/link";
import { submitAnswer } from "../feedback/actions";

export default function AnswerForm({ id, runId }: { id: string; runId: string }) {
  const [result, action, pending] = useActionState(submitAnswer.bind(null, id, runId), {});
  if (result.id) return <p role="status">Answer {result.id.slice(0, 8)} submitted for second review. <Link href="/feedback">Staff feedback</Link></p>;
  return <details className="mt-3"><summary>Answer this question</summary>
    <form action={action} className="feedback-form">
      <p>After a second reviewer approves it, the next factory run can use this answer for the same law text, citation and source quote.</p>
      <label>Proposed interpretation<textarea name="answer" required maxLength={4000} rows={2} /></label>
      <label>Reviewer label (role or initials)<input name="reviewer" required maxLength={80} /></label>
      {result.error && <p role="alert">{result.error}</p>}
      <button className="button-secondary" disabled={pending}>Submit answer</button>
    </form>
  </details>;
}
