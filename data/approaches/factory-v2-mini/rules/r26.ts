import type { Application, RuleResult } from "./types";
// @implements R-26
export function r26(app: Application): RuleResult {
  const cottageFoodFteEmployees = Number(app.cottageFoodFteEmployees ?? 0);
  const applies = true;
  const pass = cottageFoodFteEmployees <= 1;
  const reason = pass
    ? "Cottage food employee limit met."
    : `Cottage food FTE employees: ${cottageFoodFteEmployees}. Limit is 1.`;
  return { requirementId: "R-26", citation: "§23.22.170(F)(3)", applies, pass, reason };
}
