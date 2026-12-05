import type { Application, RuleResult } from "./types";
// @implements R-21
export function r21(app: Application): RuleResult {
  const trafficOrDeliveriesExceedCustomary = app.trafficOrDeliveriesExceedCustomary === true;
  const applies = true;
  const pass = !trafficOrDeliveriesExceedCustomary;
  const reason = pass
    ? "Traffic and deliveries are within customary residential levels."
    : "Traffic or deliveries exceed customary dwelling unit levels.";
  return { requirementId: "R-21", citation: "§23.22.170(E)(11)", applies, pass, reason };
}
