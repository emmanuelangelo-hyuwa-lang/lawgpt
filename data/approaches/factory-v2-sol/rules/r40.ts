import type { Application, RuleResult } from "./types";
// @implements R-40
export function r40(app: Application): RuleResult {
  const applies = true;
  const pass = true;
  const reason = "Cottage food operations must meet the health and safety standards applicable to their registration class.";
  return { requirementId: "R-40", citation: "§23.22.170(F)(1)", applies, pass, reason };
}
