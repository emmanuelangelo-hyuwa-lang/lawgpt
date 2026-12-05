import { getClauses, getSummary } from "@/lib/data";
import fields from "@/fields.json";
import samples from "@/samples.json";
import ReviewForm from "./review-form";

export default async function ReviewPage() {
  const [clauses, summary] = await Promise.all([getClauses(), getSummary()]);
  return <div><p className="eyebrow">City staff decision support</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900">Permit review copilot</h1><p className="mt-3 max-w-3xl text-lg text-slate-600">Review a home occupation application against {summary.law.title}. Staff verify the cited issues and sign the final letter.</p><ReviewForm fields={fields.fields} samples={samples} clauses={clauses} /></div>;
}
