import type { Application, RuleResult } from "./types";
// @implements R-14
export function r14(app: Application): RuleResult {
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;
  const applies = activitiesOutsideUnit;
  const pass = !applies || outsideActivityIsCraftOrLimitedStorage;
  const reason = !applies
    ? "All home occupation activities occur within the residential unit."
    : pass
      ? "Outside activity is craft activity or limited storage."
      : "Home occupation activities occur outside the residential unit; only craft activity or limited storage is allowed outside.";
  return { requirementId: "R-14", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
