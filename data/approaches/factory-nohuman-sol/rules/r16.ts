import type { Application, RuleResult } from "./types";
// @implements R-16
export function r16(app: Application): RuleResult {
  const storageReducesParking = app.storageReducesParking === true;
  const applies = true;
  const pass = !storageReducesParking;
  const reason = pass
    ? "Storage does not interfere with or reduce available parking spaces."
    : "Storage interferes with or reduces available parking spaces. No interference or reduction is allowed.";
  return { requirementId: "R-16", citation: "§23.22.170(E)(2)", applies, pass, reason };
}
