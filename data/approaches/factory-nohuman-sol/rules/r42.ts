import type { Application, RuleResult } from "./types";
// @implements R-42
export function r42(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const annualSales = Number(app.cottageFoodAnnualSalesUsd ?? 0);
  const applies = useCategory === "cottage_food";
  const pass = !applies || annualSales <= 50000;
  const reason = !applies
    ? "The cottage food sales limit does not apply to this use."
    : pass
      ? "Cottage food gross annual sales are within the $50,000 calendar-year limit."
      : `Cottage food gross annual sales: $${annualSales}. Limit is $50,000 per calendar year.`;
  return { requirementId: "R-42", citation: "§23.22.170(F)(2)", applies, pass, reason };
}
