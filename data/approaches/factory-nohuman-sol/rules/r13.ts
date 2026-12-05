import type { Application, RuleResult } from "./types";
// @implements R-13
export function r13(app: Application): RuleResult {
  const exteriorSigns = app.exteriorSigns === true;
  const otherExteriorIndication = app.otherExteriorIndication === true;
  const applies = true;
  const pass = !exteriorSigns && !otherExteriorIndication;
  const reason = pass
    ? "There is no exterior indication of the home occupation."
    : `Exterior signs: ${exteriorSigns ? "present" : "absent"}; other exterior indication: ${otherExteriorIndication ? "present" : "absent"}. No exterior indication is permitted.`;
  return { requirementId: "R-13", citation: "§23.22.170(E)(1)", applies, pass, reason };
}
