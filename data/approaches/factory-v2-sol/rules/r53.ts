import type { Application, RuleResult } from "./types";
// @implements R-53
export function r53(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "hospital_or_clinic";
  const pass = !applies;
  const reason = applies
    ? "Hospitals and clinics are prohibited as home occupations."
    : "The proposed use is not a hospital or clinic.";
  return { requirementId: "R-53", citation: "§23.22.170(G)(1)(d)", applies, pass, reason };
}
