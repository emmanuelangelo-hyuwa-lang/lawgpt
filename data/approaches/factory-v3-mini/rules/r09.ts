import type { Application, RuleResult } from "./types";
// @implements R-09
export function r09(app: Application): RuleResult {
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;
  const storageReducesParking = app.storageReducesParking === true;

  const applies = true;
  const pass = (!activitiesOutsideUnit) || (outsideActivityIsCraftOrLimitedStorage === true && storageReducesParking === false);

  const reason = pass
    ? (activitiesOutsideUnit
        ? "Outside-unit activity is limited to allowed craft assembly or storage, and parking is not reduced."
        : "All home occupation activities are within the residential unit.")
    : "Outside-unit activities are not limited to allowed craft assembly or storage, or storage reduces parking.";

  return { requirementId: "R-09", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
