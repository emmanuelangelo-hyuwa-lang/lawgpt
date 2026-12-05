import type { Application, RuleResult } from "./types";
// @implements R-24
export function r24(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const cottageFoodClass = String(app.cottageFoodClass ?? "none");

  const applicable = useCategory === "cottage_food";
  const compliant = !applicable || cottageFoodClass === "A" || cottageFoodClass === "B";
  const applies = applicable;
  const pass = !applies || compliant;

  let reason: string;
  if (!applies) {
    reason = "Not a cottage food operation.";
  } else if (pass) {
    reason = `Cottage food operation is registered as Class ${cottageFoodClass}.`;
  } else {
    reason = `Cottage food class: ${cottageFoodClass}. Must be Class A or B.`;
  }

  return { requirementId: "R-24", citation: "§23.22.170(F)(1)", applies, pass, reason };
}
