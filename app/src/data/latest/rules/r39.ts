import type { Application, RuleResult } from "./types";
// @implements R-39
export function r39(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const cottageFoodClass = String(app.cottageFoodClass ?? "none");
  const applies = useCategory === "cottage_food";
  const pass = !applies || cottageFoodClass === "A" || cottageFoodClass === "B";
  const reason = !applies
    ? "This requirement applies only to cottage food operations."
    : pass
      ? `Cottage food operation is registered as Class ${cottageFoodClass}.`
      : `Cottage food class: ${cottageFoodClass}. Registration as Class A or Class B is required.`;
  return { requirementId: "R-39", citation: "§23.22.170(F)(1)", applies, pass, reason };
}
