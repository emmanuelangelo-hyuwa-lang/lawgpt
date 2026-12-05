import type { Application, RuleResult } from "./types";
// @implements R-33
export function r33(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const maxClientsAtOneTime = Number(app.maxClientsAtOneTime ?? 0);

  const applicable = useCategory === "admin_for_prohibited_use";
  const pass = !applicable || maxClientsAtOneTime === 0;

  let reason: string;
  if (!applicable) {
    reason = "This rule does not apply to the selected use category.";
  } else if (pass) {
    reason = "No client visits at the residence.";
  } else {
    reason = `Client visits at residence: ${maxClientsAtOneTime}. Limit is 0.`;
  }

  return { requirementId: "R-33", citation: "§23.22.170(G)(2)(a)", applies: applicable, pass, reason };
}
