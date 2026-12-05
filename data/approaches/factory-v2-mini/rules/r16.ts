import type { Application, RuleResult } from "./types";
// @implements R-16
export function r16(app: Application): RuleResult {
  const productSalesOrDisplayOnSite = app.productSalesOrDisplayOnSite === true;
  const useCategory = String(app.useCategory ?? "general");

  const applies = productSalesOrDisplayOnSite || useCategory === "cottage_food";
  const pass = !applies || !productSalesOrDisplayOnSite || useCategory === "cottage_food";

  let reason: string;
  if (!applies) {
    reason = "No on-site product display or sales.";
  } else if (pass) {
    reason = "Allowed for cottage food operations.";
  } else {
    reason = "On-site product display or sales are not permitted. Limit is only by mail, telephone, internet, or other electronic communication.";
  }

  return { requirementId: "R-16", citation: "§23.22.170(E)(7)", applies, pass, reason };
}
