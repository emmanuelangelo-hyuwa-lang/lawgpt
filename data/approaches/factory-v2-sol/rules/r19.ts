import type { Application, RuleResult } from "./types";
// @implements R-19
export function r19(app: Application): RuleResult {
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const applies = true;
  const pass = floorAreaPercentOfFloor <= 25 && floorAreaSqFt <= 100;
  const reason = pass
    ? "Home occupation area is within the limits of 25% of one floor and 100 square feet."
    : `Home occupation area: ${floorAreaPercentOfFloor}% of one floor and ${floorAreaSqFt} square feet. Limits are 25% and 100 square feet.`;
  return { requirementId: "R-19", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
