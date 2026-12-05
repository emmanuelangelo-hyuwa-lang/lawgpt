import type { Application, RuleResult } from "./types";
// @implements R-50
export function r50(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "microenterprise_home_kitchen";
  const pass = true;
  const reason = applies
    ? "Microenterprise home kitchens are excepted from the eating and drinking establishment prohibition."
    : "The microenterprise home kitchen exception does not apply to this use.";
  return { requirementId: "R-50", citation: "§23.22.170(G)(1)(b)", applies, pass, reason };
}
