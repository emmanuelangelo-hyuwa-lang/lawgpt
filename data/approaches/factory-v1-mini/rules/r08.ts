import type { Application, RuleResult } from "./types";
// @implements R-08
export function r08(app: Application): RuleResult {
  const otherExteriorIndication = app.otherExteriorIndication === true;
  const applies = true;
  const pass = !otherExteriorIndication;
  const reason = pass
    ? "No exterior indication of a home occupation is reported."
    : "Exterior indication of a home occupation is present. No exterior indication is permitted.";
  return { requirementId: "R-08", citation: "§23.22.170(E)(1)", applies, pass, reason };
}
