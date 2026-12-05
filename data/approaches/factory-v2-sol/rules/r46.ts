import type { Application, RuleResult } from "./types";
// @implements R-46
export function r46(app: Application): RuleResult {
  const applies = true;
  const pass = true;
  const reason = "Kitchen equipment may be used as needed to produce products covered by the operation's registration.";
  return { requirementId: "R-46", citation: "§23.22.170(F)(4)", applies, pass, reason };
}
