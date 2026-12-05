import type { Application, RuleResult } from "./types";
// @implements R-14
export function r14(app: Application): RuleResult {
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const applies = true;
  const pass = !activitiesOutsideUnit;
  const reason = pass
    ? "All home occupation activities occur within the residential unit."
    : "Home occupation activities occur outside the residential unit. All activities must occur entirely within the unit.";
  return { requirementId: "R-14", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
