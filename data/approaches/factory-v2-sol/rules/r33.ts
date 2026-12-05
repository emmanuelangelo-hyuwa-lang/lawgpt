import type { Application, RuleResult } from "./types";
// @implements R-33
export function r33(app: Application): RuleResult {
  const largestVehicleTons = Number(app.largestVehicleTons ?? 0);
  const applies = true;
  const pass = largestVehicleTons <= 0.75;
  const reason = pass
    ? "The largest vehicle used for the occupation is within the 0.75-ton limit."
    : `Largest vehicle used for the occupation: ${largestVehicleTons} tons. Limit is 0.75 tons.`;
  return { requirementId: "R-33", citation: "§23.22.170(E)(10)", applies, pass, reason };
}
