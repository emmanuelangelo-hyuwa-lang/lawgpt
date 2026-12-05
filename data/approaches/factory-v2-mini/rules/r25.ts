import type { Application, RuleResult } from "./types";
// @implements R-25
export function r25(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const cottageFoodAnnualSalesUsd = Number(app.cottageFoodAnnualSalesUsd ?? 0);

  const applicable = useCategory === "cottage_food";
  const compliant = !applicable || cottageFoodAnnualSalesUsd <= 50000;
  const applies = applicable;
  const pass = !applies || compliant;

  const reason = pass
    ? applicable
      ? `Cottage food sales are within the limit.`
      : `This rule does not apply.`
    : `Cottage food annual sales: $${cottageFoodAnnualSalesUsd}. Limit is $50,000.`;

  return { requirementId: "R-25", citation: "§23.22.170(F)(2)", applies, pass, reason };
}
