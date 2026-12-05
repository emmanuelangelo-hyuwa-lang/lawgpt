import Link from "next/link";
import { getClauses, getSummary } from "@/lib/data";
import fields from "@/fields.json";
import originalSamples from "@/samples.json";
import ReviewForm from "./review-form";

export default async function ReviewPage() {
  const [clauses, summary] = await Promise.all([getClauses(), getSummary()]);
  const base = originalSamples[0].input;
  const samples = [
    { id: "workshop", name: "Garage craft workshop", note: "Small craft assembly in a garage. Parking stays available.", input: { ...base, activitiesOutsideUnit: true, outsideActivityIsCraftOrLimitedStorage: true } },
    { id: "chemicals", name: "Pool chemical storage", note: "The applicant reports storing hazardous materials beyond customary household quantities.", input: { ...base, storesHazardousMaterials: true } },
    { id: "food", name: "Cottage food, two employees", note: "A Class A operation reports two full-time-equivalent employees.", input: { ...base, useCategory: "cottage_food", cottageFoodClass: "A", cottageFoodFteEmployees: 2 } },
    ...originalSamples.map((s, index) => ({ ...s, name: index === 0 ? "Indoor home business" : "Employees and visitors" })),
  ];
  return <div><p className="eyebrow">City staff decision support</p><h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900">Permit review copilot</h1><p className="mt-3 max-w-3xl text-lg text-slate-600">Review a home occupation application against {summary.law.title}. Staff verify the cited issues and sign the final letter.</p><ReviewForm fields={fields.fields} samples={samples} clauses={clauses} /><Link href="/trace" className="next-link">Inspect the law and rules →</Link></div>;
}
