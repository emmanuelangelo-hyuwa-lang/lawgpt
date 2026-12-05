import type { Application, RuleResult } from "./types";
// @implements R-25
export function r25(app: Application): RuleResult {
  const productSalesOrDisplayOnSite = app.productSalesOrDisplayOnSite === true;
  const applies = true;
  const pass = !productSalesOrDisplayOnSite;
  const reason = pass
    ? "No products or merchandise are displayed or sold on site."
    : "Products or merchandise are displayed or sold on site. No on-site display or sale is permitted.";
  return { requirementId: "R-25", citation: "§23.22.170(E)(7)", applies, pass, reason };
}
