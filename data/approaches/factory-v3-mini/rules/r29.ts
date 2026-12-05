import type { Application, RuleResult } from "./types";
// @implements R-29
export function r29(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applicable = useCategory === "eating_or_drinking_establishment";
  const applies = applicable;
  const pass = !applicable || useCategory !== "eating_or_drinking_establishment";
  const reason = pass
    ? applicable
      ? "Not an eating or drinking establishment, or it qualifies as the listed exception."
      : "This rule does not apply."
    : "Eating or drinking establishment is not allowed as a home occupation. Limit is none, except microenterprise home kitchen operations.";
  return { requirementId: "R-29", citation: "§23.22.170(G)(1)(b)", applies, pass, reason };
}
