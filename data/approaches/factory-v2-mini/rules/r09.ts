import type { Application, RuleResult } from "./types";
// @implements R-09
export function r09(app: Application): RuleResult {
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;

  const applies = activitiesOutsideUnit;
  const pass = !applies || outsideActivityIsCraftOrLimitedStorage;

  let reason: string;
  if (!applies) {
    reason = "All activities are within the residential unit.";
  } else if (pass) {
    reason = "Outside activities are limited to allowed craft assembly or storage.";
  } else {
    reason = "Activities outside the unit are not limited to allowed craft assembly or storage.";
  }

  return { requirementId: "R-09", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
