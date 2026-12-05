import type { Application, RuleResult } from "./types";
// @implements R-49
export function r49(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = true;
  const pass = useCategory !== "eating_or_drinking_establishment" && useCategory !== "microenterprise_home_kitchen";
  const reason = pass
    ? "The proposed use is not a prohibited eating or drinking establishment or microenterprise home kitchen."
    : useCategory === "microenterprise_home_kitchen"
      ? "A microenterprise home kitchen is prohibited as a home occupation."
      : "An eating or drinking establishment is prohibited as a home occupation.";
  return { requirementId: "R-49", citation: "§23.22.170(G)(1)(b)", applies, pass, reason };
}
