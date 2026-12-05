import type { Application, RuleResult } from "./types";
// @implements R-25
export function r25(app: Application): RuleResult {
  const cottageFoodAnnualSalesUsd = Number(app.cottageFoodAnnualSalesUsd ?? 0);
  const applies = cottageFoodAnnualSalesUsd > 0;
  const pass = !applies || cottageFoodAnnualSalesUsd <= 50000;
  const citation = "§23.22.170(F)(2)";
  const reason = pass
    ? applies
      ? `Gross annual sales are $${cottageFoodAnnualSalesUsd}. Limit is $50,000.`
      : "No cottage food sales reported."
    : `Gross annual sales are $${cottageFoodAnnualSalesUsd}. Limit is $50,000.`;
  return { requirementId: "R-25", citation, applies, pass, reason };
}
