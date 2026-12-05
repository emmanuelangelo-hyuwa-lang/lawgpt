import type { Application, RuleResult } from "./types";
// @implements R-10
export function r10(app: Application): RuleResult {
  const storageReducesParking = app.storageReducesParking === true;
  const applies = true;
  const pass = !storageReducesParking;
  const reason = pass
    ? "Storage does not interfere with or reduce parking spaces."
    : "Storage reduces parking spaces. Not allowed.";
  return { requirementId: "R-10", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
