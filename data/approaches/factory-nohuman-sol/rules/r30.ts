import type { Application, RuleResult } from "./types";
// @implements R-30
export function r30(app: Application): RuleResult {
  const applies = true;
  const pass = false;
  const reason = "Approval is withheld because material types and quantities cannot be verified as ordinary household products in quantities customary for routine use in one dwelling unit.";
  return { requirementId: "R-30", citation: "§23.22.170(E)(8)", applies, pass, reason };
}
