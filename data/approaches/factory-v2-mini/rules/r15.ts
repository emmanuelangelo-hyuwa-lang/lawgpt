import type { Application, RuleResult } from "./types";
// @implements R-15
export function r15(app: Application): RuleResult {
  const maxClientsAtOneTime = Number(app.maxClientsAtOneTime ?? 0);
  const applies = true;
  const pass = maxClientsAtOneTime <= 3;
  const reason = pass
    ? `Clients or customers on the premises at one time: ${maxClientsAtOneTime}. Limit is 3.`
    : `Clients or customers on the premises at one time: ${maxClientsAtOneTime}. Limit is 3.`;
  return { requirementId: "R-15", citation: "§23.22.170(E)(6)(b)", applies, pass, reason };
}
