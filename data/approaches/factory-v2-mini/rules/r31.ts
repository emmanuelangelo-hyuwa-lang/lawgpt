import type { Application, RuleResult } from "./types";
// @implements R-31
export function r31(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applicable = useCategory === "hospital_or_clinic";
  const pass = !applicable || useCategory !== "hospital_or_clinic";
  const applies = applicable;
  const reason = applies
    ? pass
      ? "Hospitals and clinics are not allowed as home occupations."
      : `Use category is ${useCategory}. Hospitals and clinics are not permitted.`
    : "This rule does not apply to this use category.";

  return { requirementId: "R-31", citation: "§23.22.170(G)(1)(d)", applies, pass, reason };
}
