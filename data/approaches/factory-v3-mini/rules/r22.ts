import type { Application, RuleResult } from "./types";
// @implements R-22
export function r22(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const usesNonHouseholdEquipment = app.usesNonHouseholdEquipment === true;

  const applicable = true;
  const compliant = useCategory === "cottage_food" || usesNonHouseholdEquipment === false;
  const applies = applicable;
  const pass = !applies ? true : compliant;

  let reason: string;
  if (!applies) {
    reason = "Not applicable.";
  } else if (pass) {
    reason = useCategory === "cottage_food"
      ? "Cottage food operations are allowed this equipment use."
      : "No non-household equipment use reported.";
  } else {
    reason = "Non-household equipment is not allowed for this use category.";
  }

  return { requirementId: "R-22", citation: "§23.22.170(E)(12)", applies, pass, reason };
}
