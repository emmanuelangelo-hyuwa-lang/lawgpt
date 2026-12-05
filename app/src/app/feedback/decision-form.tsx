"use client";
import { useActionState, useState } from "react";
import { recordDecision } from "./actions";

export default function DecisionForm({ id }: { id: string }) {
  const [error, action, pending] = useActionState(recordDecision.bind(null, id), "");
  const [reviewer, setReviewer] = useState("");
  const [reason, setReason] = useState("");
  return <form action={action} className="feedback-form">
    <label>Second reviewer label (role or initials)<input name="reviewer" value={reviewer} onChange={e => setReviewer(e.target.value)} maxLength={80} required /></label>
    <label>Reason for decision<textarea name="reason" value={reason} onChange={e => setReason(e.target.value)} rows={2} maxLength={4000} required /></label>
    {error && <p role="alert">{error}</p>}
    <div className="flex gap-3"><button className="button-primary" name="action" value="approve" disabled={pending}>Approve</button>
      <button className="button-secondary" name="action" value="reject" disabled={pending}>Reject</button></div>
  </form>;
}
