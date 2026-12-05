import type { Application, RuleResult } from "./types";
// @implements R-02
export function r02(app: Application): RuleResult {
  const pass = app.exteriorSignage !== true;
  return { requirementId: "R-02", citation: "§1(B)", applies: true, pass,
    reason: pass ? "No exterior sign" : "Exterior signage is not permitted." };
}
