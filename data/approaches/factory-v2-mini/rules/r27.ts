import type { Application, RuleResult } from "./types";
// @implements R-27
export function r27(app: Application): RuleResult {
  const cottageFoodEquipmentCausesHazardOrVentsToNeighbors = app.cottageFoodEquipmentCausesHazardOrVentsToNeighbors === true;
  const applies = true;
  const pass = cottageFoodEquipmentCausesHazardOrVentsToNeighbors === false;
  const reason = pass
    ? "Cottage food equipment does not create hazards or vent toward neighboring residential uses."
    : "Cottage food equipment creates a hazard or vents toward neighboring residential uses.";
  return { requirementId: "R-27", citation: "§23.22.170(F)(4)", applies, pass, reason };
}
