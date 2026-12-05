import type { Application, RuleResult } from "./types";
// @implements R-23
export function r23(app: Application): RuleResult {
  const visitsDuringProhibitedHours = app.clientVisitsBetween10pmAnd7am === true;
  const applies = true;
  const pass = !visitsDuringProhibitedHours;
  const reason = pass
    ? "No client or customer visits occur between 10 p.m. and 7 a.m."
    : "Client or customer visits occur between 10 p.m. and 7 a.m., when visits are prohibited.";
  return { requirementId: "R-23", citation: "§23.22.170(E)(6)(a)", applies, pass, reason };
}
