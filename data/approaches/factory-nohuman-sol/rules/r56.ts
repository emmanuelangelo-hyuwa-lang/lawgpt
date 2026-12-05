import type { Application, RuleResult } from "./types";
// @implements R-56
export function r56(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const maxClientsAtOneTime = Number(app.maxClientsAtOneTime ?? 0);
  const applies = useCategory === "admin_for_prohibited_use";
  const pass = !applies || maxClientsAtOneTime === 0;
  const reason = !applies
    ? "This restriction does not apply to this use category."
    : pass
      ? "No client visits are planned at the residence."
      : `Clients at one time: ${maxClientsAtOneTime}. The limit is 0; no client visits are permitted at the residence.`;
  return { requirementId: "R-56", citation: "§23.22.170(G)(2)(a)", applies, pass, reason };
}
