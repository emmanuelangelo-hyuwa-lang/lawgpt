"use server";

import { review } from "@/data/latest/rules/index";
import fieldsJson from "@/fields.json";

export type ReviewState = { decision: "approved" | "corrections_needed"; issues: { requirementId: string; citation: string; reason: string }[]; letter: string } | null;

export async function submitReview(_previous: ReviewState, formData: FormData): Promise<ReviewState> {
  const application: Record<string, string | number | boolean> = {};
  for (const field of fieldsJson.fields) {
    const raw = formData.get(field.name);
    if (field.type === "boolean") application[field.name] = raw === "on";
    else if (field.type === "number" || field.type === "integer") application[field.name] = Number(raw);
    else application[field.name] = String(raw ?? "");
  }
  const result = review(application);
  return { decision: result.decision as "approved" | "corrections_needed", issues: result.issues.map(({ requirementId, citation, reason }) => ({ requirementId, citation, reason })), letter: result.letter };
}
