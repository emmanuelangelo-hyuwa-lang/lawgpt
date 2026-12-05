import type { Application, RuleResult } from "./types";
// @implements R-31
export function r31(app: Application): RuleResult {
  const nuisancePerceptibleAtLotLine = app.nuisancePerceptibleAtLotLine === true;
  const applies = true;
  const pass = !nuisancePerceptibleAtLotLine;
  const reason = pass
    ? "No prohibited nuisance is perceptible at or beyond any lot line."
    : "A nuisance is perceptible at or beyond a lot line. No such perceptible nuisance is allowed.";
  return { requirementId: "R-31", citation: "§23.22.170(E)(9)", applies, pass, reason };
}
