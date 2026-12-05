import type { Application, RuleResult } from "./types";
// @implements R-34
export function r34(app: Application): RuleResult {
  const trafficOrDeliveriesExceedCustomary = app.trafficOrDeliveriesExceedCustomary === true;
  const applies = true;
  const pass = !trafficOrDeliveriesExceedCustomary;
  const reason = pass
    ? "Traffic stays within normal local levels and deliveries do not exceed customary residential frequency."
    : "Traffic or deliveries exceed customary levels. Traffic must stay within normal levels on the street and in the vicinity, and deliveries must be no more frequent than for comparable nearby dwellings.";
  return { requirementId: "R-34", citation: "§23.22.170(E)(11)", applies, pass, reason };
}
