import type { Application, RuleResult } from "./types";
// @implements R-27
export function r27(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const cottageFoodEquipmentCausesHazardOrVentsToNeighbors = app.cottageFoodEquipmentCausesHazardOrVentsToNeighbors === true;

  const applicable = useCategory === "cottage_food";
  const compliant = cottageFoodEquipmentCausesHazardOrVentsToNeighbors === false;
  const applies = applicable;
  const pass = !applies || compliant;

  const reason = !applies
    ? "Not a cottage food use."
    : pass
      ? "Cottage food equipment meets the residential and venting limits."
      : "Cottage food equipment causes a hazard or vents toward neighbors. Not allowed.";

  return { requirementId: "R-27", citation: "§23.22.170(F)(4)", applies, pass, reason };
}
