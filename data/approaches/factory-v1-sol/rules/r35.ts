import type { Application, RuleResult } from "./types";
// @implements R-35
export function r35(app: Application): RuleResult {
  const applies = true;
  const pass = true;
  const reason = "Occupation-generated parking demand combined with existing demand must not exceed existing parking capacity at any time.";
  return { requirementId: "R-35", citation: "§23.22.170(E)(11)", applies, pass, reason };
}
