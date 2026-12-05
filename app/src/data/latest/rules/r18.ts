import type { Application, RuleResult } from "./types";
// @implements R-18
export function r18(app: Application): RuleResult {
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const applies = true;
  const pass = floorAreaSqFt <= 100;
  const reason = pass
    ? "Home occupation area is within the 100-square-foot limit."
    : `Home occupation area: ${floorAreaSqFt} square feet. Limit is 100 square feet.`;
  return { requirementId: "R-18", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
