"use server";

import { review } from "@/data/latest/rules/index";
import fieldsJson from "@/fields.json";
import requirements from "@/data/latest/requirements.json";

// Requirements whose logic is literally `true` cannot fail on any application: either they point to another law,
// or the form has no field for them. They are listed for staff instead of being counted as met.
const NOT_CHECKED = (requirements as { id: string; citation: string; summary: string; logic: string; ambiguity: { resolvedBy: string | null } }[])
  .filter((r) => r.logic.trim() === "true" && r.ambiguity.resolvedBy !== "human")
  .map(({ id, citation, summary }) => ({ requirementId: id, citation, summary }));

export type ReviewState = { decision: "approved" | "corrections_needed"; issues: { requirementId: string; citation: string; reason: string }[]; verify: { requirementId: string; citation: string; summary: string }[]; letter: string } | null;

export async function submitReview(_previous: ReviewState, formData: FormData): Promise<ReviewState> {
  const application: Record<string, string | number | boolean> = {};
  for (const field of fieldsJson.fields) {
    const raw = formData.get(field.name);
    if (field.type === "boolean") application[field.name] = raw === "on";
    else if (field.type === "number" || field.type === "integer") application[field.name] = Number(raw);
    else application[field.name] = String(raw ?? "");
  }
  const result = review(application);
  const letter = `${result.letter}\n\nNot checked automatically (staff must verify):\n${NOT_CHECKED.map((v) => `- ${v.summary} (${v.citation})`).join("\n")}`;
  return { decision: result.decision as "approved" | "corrections_needed", issues: result.issues.map(({ requirementId, citation, reason }) => ({ requirementId, citation, reason })), verify: NOT_CHECKED, letter };
}
