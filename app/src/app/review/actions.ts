"use server";

import { review } from "@/data/latest/rules/index";
import fieldsJson from "@/fields.json";

import { getSummary } from "@/lib/data";

type Field = { name: string; label: string; type: string; options?: string[] };
type Issue = { requirementId: string; citation: string; reason: string };
type Verify = { requirementId: string; citation: string; summary: string };

export type ReviewState =
  | { ok: false; errors: Record<string, string> }
  | { ok: true; runId: string; application: Record<string, string | number | boolean>; decision: "approved" | "corrections_needed"; issues: Issue[]; verify: Verify[]; letter: string }
  | null;

/** Server-side validation: never run the rules on input the form could not have produced. */
function parse(formData: FormData) {
  const application: Record<string, string | number | boolean> = {};
  const errors: Record<string, string> = {};
  for (const field of fieldsJson.fields as Field[]) {
    const raw = formData.get(field.name);
    if (field.type === "boolean") {
      if (raw !== null && raw !== "on") errors[field.name] = "must be a checkbox value";
      application[field.name] = raw === "on";
    } else if (field.type === "number" || field.type === "integer") {
      const text = typeof raw === "string" ? raw.trim() : "";
      const n = Number(text);
      if (text === "" || !Number.isFinite(n)) errors[field.name] = "a number is required";
      else if (n < 0) errors[field.name] = "cannot be negative";
      else if (field.type === "integer" && !Number.isInteger(n)) errors[field.name] = "must be a whole number";
      application[field.name] = n;
    } else {
      const text = typeof raw === "string" ? raw : "";
      if (field.options && !field.options.includes(text)) errors[field.name] = `must be one of: ${field.options.join(", ")}`;
      application[field.name] = text;
    }
  }
  return { application, errors };
}

export async function submitReview(_previous: ReviewState, formData: FormData): Promise<ReviewState> {
  const { application, errors } = parse(formData);
  if (Object.keys(errors).length) return { ok: false, errors };
  const result = review(application);
  return {
    ok: true,
    application,
    runId: (await getSummary()).runId,
    decision: result.decision as "approved" | "corrections_needed",
    issues: result.issues.map(({ requirementId, citation, reason }) => ({ requirementId, citation, reason })),
    verify: result.verify,
    letter: result.letter,
  };
}
