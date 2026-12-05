import type { Application, RuleResult } from "./types";
// @implements R-15
export function r15(app: Application): RuleResult {
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;
  const applies = activitiesOutsideUnit && outsideActivityIsCraftOrLimitedStorage;
  const pass = true;
  const reason = applies
    ? "The exception allows demonstrably small craft assembly or limited materials storage entirely inside a garage or accessory building, confirmed by plans, photographs, or inspection."
    : "The garage or accessory-building exception does not apply to this activity.";
  return { requirementId: "R-15", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
