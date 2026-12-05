import type { Application, RuleResult } from "./types";
// @implements R-33
export function r33(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const maxClientsAtOneTime = Number(app.maxClientsAtOneTime ?? 0);

  const applies = useCategory === "admin_for_prohibited_use";
  const pass = !applies || maxClientsAtOneTime <= 0;
  const citation = "§23.22.170(G)(2)(a)";

  let reason: string;
  if (!applies) {
    reason = "Not an administrative activity ancillary to a prohibited use.";
  } else if (pass) {
    reason = "No client visits at the residence.";
  } else {
    reason = `Client visits at the residence: ${maxClientsAtOneTime}. Limit is 0.`;
  }

  return { requirementId: "R-33", citation, applies, pass, reason };
}
