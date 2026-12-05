import type { Application, RuleResult } from "./types";
// @implements R-37
export function r37(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "cottage_food";
  const pass = true;
  const reason = applies
    ? "The cottage food exception allows equipment only after staff verifies from your documentation that each item is kitchen equipment needed for a registered product and meets all of F(4)."
    : "The cottage food equipment exception does not apply to this use.";
  return { requirementId: "R-37", citation: "§23.22.170(E)(12)", applies, pass, reason };
}
