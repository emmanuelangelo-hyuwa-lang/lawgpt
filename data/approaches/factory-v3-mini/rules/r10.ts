import type { Application, RuleResult } from "./types";
// @implements R-10
export function r10(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;
  const storageReducesParking = app.storageReducesParking === true;

  const applicable = useCategory === "general";
  const compliant = (!activitiesOutsideUnit || outsideActivityIsCraftOrLimitedStorage) && !storageReducesParking;
  const applies = applicable;
  const pass = !applies || compliant;

  let reason: string;
  if (!applies) {
    reason = "This use category is not subject to this storage rule.";
  } else if (pass) {
    reason = "Storage does not interfere with parking spaces.";
  } else if (storageReducesParking) {
    reason = "Storage reduces parking spaces. Limit is none.";
  } else {
    reason = "Outside activities are not limited to craft or storage, as required.";
  }

  return { requirementId: "R-10", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
