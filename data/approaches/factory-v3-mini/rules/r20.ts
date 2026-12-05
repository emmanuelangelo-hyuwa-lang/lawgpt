import type { Application, RuleResult } from "./types";
// @implements R-20
export function r20(app: Application): RuleResult {
  const largestVehicleTons = Number(app.largestVehicleTons ?? 0);
  const applies = largestVehicleTons > 0;
  const pass = !applies || largestVehicleTons <= 0.75;
  const reason = pass
    ? "Vehicle size complies with the limit."
    : `Largest vehicle: ${largestVehicleTons} tons. Limit is 0.75 tons.`;
  return { requirementId: "R-20", citation: "§23.22.170(E)(10)", applies, pass, reason };
}
