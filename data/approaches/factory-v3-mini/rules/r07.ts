import type { Application, RuleResult } from "./types";
// @implements R-07
export function r07(app: Application): RuleResult {
  const hasBusinessLicense = app.hasBusinessLicense === true;
  const applies = true;
  const pass = hasBusinessLicense;
  const reason = pass
    ? "Separate City of Alhambra business license confirmed."
    : "Separate City of Alhambra business license is required for each home occupation.";

  return { requirementId: "R-07", citation: "§23.22.170(D)", applies, pass, reason };
}
