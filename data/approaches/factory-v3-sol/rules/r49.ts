import type { Application, RuleResult } from "./types";
// @implements R-49
export function r49(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = true;
  const pass = useCategory !== "eating_or_drinking_establishment";
  const reason = pass
    ? "The use is not an eating or drinking establishment."
    : "The use is an eating or drinking establishment, which is prohibited as a home occupation.";
  return { requirementId: "R-49", citation: "§23.22.170(G)(1)(b)", applies, pass, reason };
}
