import type { Application, RuleResult } from "./types";
// @implements R-22
export function r22(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const nonResidentWorkers = Number(app.nonResidentWorkers ?? 0);
  const cottageFoodFteEmployees = Number(app.cottageFoodFteEmployees ?? 0);
  const applies = useCategory === "cottage_food" && nonResidentWorkers === 0 && cottageFoodFteEmployees <= 1;
  const pass = true;
  const reason = applies
    ? "The cottage food exception allows up to one full-time equivalent cottage food employee in addition to household participants."
    : "The cottage food employee exception does not apply.";
  return { requirementId: "R-22", citation: "§23.22.170(E)(5)", applies, pass, reason };
}
