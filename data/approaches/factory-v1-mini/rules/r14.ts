import type { Application, RuleResult } from "./types";
// @implements R-14
export function r14(app: Application): RuleResult {
  const clientVisitsBetween10pmAnd7am = app.clientVisitsBetween10pmAnd7am === true;
  const applies = true;
  const pass = !clientVisitsBetween10pmAnd7am;
  const reason = pass
    ? "No client or customer visits occur between 10:00 p.m. and 7:00 a.m."
    : "Client or customer visits occur between 10:00 p.m. and 7:00 a.m., which is not allowed.";
  return { requirementId: "R-14", citation: "§23.22.170(E)(6)(a)", applies, pass, reason };
}
