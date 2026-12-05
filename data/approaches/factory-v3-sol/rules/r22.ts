import type { Application, RuleResult } from "./types";
// @implements R-22
export function r22(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "cottage_food";
  const pass = true;
  const reason = applies
    ? "Cottage food operations may employ one full-time equivalent cottage food employee in addition to household participants."
    : "The cottage food employee exception does not apply to this use.";
  return { requirementId: "R-22", citation: "§23.22.170(E)(5)", applies, pass, reason };
}
