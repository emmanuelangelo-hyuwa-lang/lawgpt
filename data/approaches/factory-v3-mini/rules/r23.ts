import type { Application, RuleResult } from "./types";
// @implements R-23
export function r23(app: Application): RuleResult {
  const exteriorSigns = app.exteriorSigns === true;
  const applies = true;
  const pass = exteriorSigns === false;
  const reason = pass
    ? "No exterior signs are proposed."
    : "Exterior signs are proposed. Limit is none.";
  return { requirementId: "R-23", citation: "§23.22.170(E)(13)", applies, pass, reason };
}
