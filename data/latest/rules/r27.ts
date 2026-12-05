import type { Application, RuleResult } from "./types";
// @implements R-27
export function r27(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "cottage_food";
  const pass = true;
  const reason = applies
    ? "The cottage food exception allows direct sales subject to the cottage-food-product restriction."
    : "The cottage food exception does not apply to this use.";
  return { requirementId: "R-27", citation: "§23.22.170(E)(7)", applies, pass, reason };
}
