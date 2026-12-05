import type { Application, RuleResult } from "./types";
// @implements R-18
export function r18(app: Application): RuleResult {
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);
  const applies = true;
  const pass = floorAreaSqFt <= 100 && floorAreaPercentOfFloor <= 25;
  const reason = pass
    ? "Home occupation area meets the limits of 100 square feet and 25% of floor area."
    : `Home occupation area: ${floorAreaSqFt} square feet and ${floorAreaPercentOfFloor}% of floor area. Limits are 100 square feet and 25%.`;
  return { requirementId: "R-18", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
