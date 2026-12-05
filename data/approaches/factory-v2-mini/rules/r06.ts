import type { Application, RuleResult } from "./types";
// @implements R-06
export function r06(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "microenterprise_home_kitchen";
  const pass = true;
  const reason = applies
    ? "Microenterprise home kitchen operation: compliance with Chapter 18.02 is required."
    : "Not a microenterprise home kitchen operation."
  return { requirementId: "R-06", citation: "§23.22.170(C)(3)(c)", applies, pass, reason };
}
