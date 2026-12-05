import type { Application, RuleResult } from "./types";
// @implements R-24
export function r24(app: Application): RuleResult {
  const cottageFoodClass = String(app.cottageFoodClass ?? "none");
  const applies = true;
  const pass = cottageFoodClass === "A" || cottageFoodClass === "B";
  const reason = pass
    ? `Cottage food class is ${cottageFoodClass}.`
    : `Cottage food class is ${cottageFoodClass}. Must be A or B.`;
  return { requirementId: "R-24", citation: "§23.22.170(F)(1)", applies, pass, reason };
}
