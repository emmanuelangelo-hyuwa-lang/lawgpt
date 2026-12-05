import type { Application, RuleResult } from "./types";
// @implements R-48
export function r48(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "vehicle_sales_or_service";
  const pass = !applies;
  const reason = applies
    ? "Automobile and vehicle sales and services are prohibited as home occupations."
    : "The proposed use is not automobile or vehicle sales or service.";
  return { requirementId: "R-48", citation: "§23.22.170(G)(1)(a)", applies, pass, reason };
}
