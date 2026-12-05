import type { Application, RuleResult } from "./types";
// @implements R-36
export function r36(app: Application): RuleResult {
  const usesNonHouseholdEquipment = app.usesNonHouseholdEquipment === true;
  const applies = true;
  const pass = !usesNonHouseholdEquipment;
  const reason = pass
    ? "Materials and mechanical equipment are recognized as normal household or hobby use."
    : "Materials or mechanical equipment are not clearly recognized as normal household or hobby use. Only clearly recognized household or hobby items are allowed.";
  return { requirementId: "R-36", citation: "§23.22.170(E)(12)", applies, pass, reason };
}
