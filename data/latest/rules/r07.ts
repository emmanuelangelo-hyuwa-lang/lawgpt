import type { Application, RuleResult } from "./types";
// @implements R-07
export function r07(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const hasCountyHealthPermit = app.hasCountyHealthPermit === true;
  const applies = useCategory === "microenterprise_home_kitchen";
  const pass = !applies || hasCountyHealthPermit;
  const reason = !applies
    ? "This requirement applies only to microenterprise home kitchens."
    : pass
      ? "The required county public health permit has been obtained."
      : "No Los Angeles County Department of Public Health permit has been obtained; one is required before opening for business.";
  return { requirementId: "R-07", citation: "§23.22.170(C)(3)(a)", applies, pass, reason };
}
