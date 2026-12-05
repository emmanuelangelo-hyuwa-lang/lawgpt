import type { Application, RuleResult } from "./types";
// @implements R-19
export function r19(app: Application): RuleResult {
  const nuisancePerceptibleAtLotLine = app.nuisancePerceptibleAtLotLine === true;
  const applies = true;
  const pass = !nuisancePerceptibleAtLotLine;
  const reason = pass
    ? "No prohibited nuisance is perceptible at or beyond the lot line."
    : "A nuisance is perceptible at or beyond the lot line."
  ;
  return { requirementId: "R-19", citation: "§23.22.170(E)(9)", applies, pass, reason };
}
