import type { Application, RuleResult } from "./types";
// @implements R-01
export function r01(app: Application): RuleResult {
  const applies = true;
  const pass = true;
  const reason = "This section applies to home occupations in every residential unit, regardless of zoning.";
  return { requirementId: "R-01", citation: "§23.22.170(B)", applies, pass, reason };
}
