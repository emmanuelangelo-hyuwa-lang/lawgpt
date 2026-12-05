import type { Application, RuleResult } from "./types";
// @implements R-04
export function r04(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "microenterprise_home_kitchen";
  const pass = true;
  const reason = applies
    ? "Your microenterprise home kitchen is exempt from general home occupation standards and city operating permit requirements, but must meet its specific standards."
    : "The microenterprise home kitchen exception does not apply to this use.";
  return { requirementId: "R-04", citation: "§23.22.170(C)", applies, pass, reason };
}
