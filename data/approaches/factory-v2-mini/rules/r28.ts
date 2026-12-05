import type { Application, RuleResult } from "./types";
// @implements R-28
export function r28(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applicable = useCategory !== "general";
  const pass = useCategory !== "vehicle_sales_or_service";
  const applies = applicable;
  const reason = pass
    ? "Vehicle sales or services are not indicated."
    : "Vehicle sales or services are not permitted as a home occupation.";
  return { requirementId: "R-28", citation: "§23.22.170(G)(1)(a)", applies, pass, reason };
}
