import type { Application, RuleResult } from "./types";
// @implements R-45
export function r45(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const causesHazardOrVentsToNeighbors = app.cottageFoodEquipmentCausesHazardOrVentsToNeighbors === true;
  const applies = useCategory === "cottage_food";
  const pass = !applies || !causesHazardOrVentsToNeighbors;
  const reason = !applies
    ? "This requirement applies only to cottage food uses."
    : pass
      ? "Kitchen equipment creates no prohibited hazards, noticeable lot-line smoke or steam, or venting toward neighboring residential uses."
      : "Kitchen equipment causes a safety hazard, noticeable smoke or steam at an adjoining residential lot line, or venting toward neighboring residential uses; none is allowed.";
  return { requirementId: "R-45", citation: "§23.22.170(F)(4)", applies, pass, reason };
}
