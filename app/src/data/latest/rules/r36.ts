import type { Application, RuleResult } from "./types";
// @implements R-36
export function r36(app: Application): RuleResult {
  const usesNonHouseholdEquipment = app.usesNonHouseholdEquipment === true;
  const useCategory = String(app.useCategory ?? "general");
  const applies = usesNonHouseholdEquipment;
  const pass = !applies || useCategory === "cottage_food";
  const reason = !applies
    ? "Materials and equipment are ordinary household or hobby items."
    : pass
      ? "Cottage food use is exempt from the household or hobby equipment restriction."
      : "Non-household materials or equipment are used. Only ordinary household or hobby items are allowed for this use.";
  return { requirementId: "R-36", citation: "§23.22.170(E)(12)", applies, pass, reason };
}
