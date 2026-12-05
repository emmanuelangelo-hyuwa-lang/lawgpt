import type { Application, RuleResult } from "./types";
// @implements R-38
export function r38(app: Application): RuleResult {
  const exteriorSigns = app.exteriorSigns === true;
  const applies = true;
  const pass = !exteriorSigns;
  const reason = pass
    ? "No signs are indicated for the home occupation."
    : "Signs are present. No interior or exterior signs are permitted for a home occupation.";
  return { requirementId: "R-38", citation: "§23.22.170(E)(13)", applies, pass, reason };
}
