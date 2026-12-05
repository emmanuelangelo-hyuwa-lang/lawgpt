import type { Application, RuleResult } from "./types";
// @implements R-25
export function r25(app: Application): RuleResult {
  const productSalesOrDisplayOnSite = app.productSalesOrDisplayOnSite === true;
  const useCategory = String(app.useCategory ?? "general");
  const applies = productSalesOrDisplayOnSite;
  const pass = !applies || useCategory === "cottage_food";
  const reason = !applies
    ? "No products or merchandise are displayed or sold on site."
    : pass
      ? "On-site product display or sales are allowed for cottage food uses."
      : "Products or merchandise are displayed or sold on site; this is prohibited for uses other than cottage food.";
  return { requirementId: "R-25", citation: "§23.22.170(E)(7)", applies, pass, reason };
}
