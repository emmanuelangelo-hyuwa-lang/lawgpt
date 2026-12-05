import type { Application, RuleResult } from "./types";
// @implements R-19
export function r19(app: Application): RuleResult {
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);
  const applies = true;
  const pass = floorAreaPercentOfFloor <= 25;
  const reason = pass
    ? "The home occupation occupies no more than 25% of the gross area of one floor."
    : `Home occupation area: ${floorAreaPercentOfFloor}% of one floor. Limit is 25%.`;
  return { requirementId: "R-19", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
