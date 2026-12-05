import type { Application, RuleResult } from "./types";
// @implements R-01
export function r01(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applicable = ["family_day_care", "short_term_rental", "microenterprise_home_kitchen", "cottage_food", "personal_service", "admin_for_prohibited_use"].includes(useCategory);
  const applies = applicable;
  const pass = !applies || true;
  const reason = applies
    ? "This is a home occupation in a residential unit and the section applies."
    : "This application is not a home occupation in a residential unit.";
  return { requirementId: "R-01", citation: "§23.22.170(B)", applies, pass, reason };
}
