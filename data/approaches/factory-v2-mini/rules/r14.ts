import type { Application, RuleResult } from "./types";
// @implements R-14
export function r14(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const clientVisitsBetween10pmAnd7am = app.clientVisitsBetween10pmAnd7am === true;

  const applicable = useCategory === "general";
  const pass = !applicable || clientVisitsBetween10pmAnd7am === false;

  let reason: string;
  if (!applicable) {
    reason = "This rule applies only to general home occupations.";
  } else if (pass) {
    reason = "No client visits are scheduled between 10:00 p.m. and 7:00 a.m.";
  } else {
    reason = "Client visits between 10:00 p.m. and 7:00 a.m. are not allowed. Limit is none.";
  }

  return { requirementId: "R-14", citation: "§23.22.170(E)(6)(a)", applies: applicable, pass, reason };
}
