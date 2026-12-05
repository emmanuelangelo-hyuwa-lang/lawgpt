import type { Application, RuleResult } from "./types";
// @implements R-24
export function r24(app: Application): RuleResult {
  const maxClientsAtOneTime = Number(app.maxClientsAtOneTime ?? 0);
  const applies = true;
  const pass = maxClientsAtOneTime <= 3;
  const reason = pass
    ? "No more than three clients or customers will be present at one time."
    : `Clients or customers present at one time: ${maxClientsAtOneTime}. Limit is 3.`;
  return { requirementId: "R-24", citation: "§23.22.170(E)(6)(b)", applies, pass, reason };
}
