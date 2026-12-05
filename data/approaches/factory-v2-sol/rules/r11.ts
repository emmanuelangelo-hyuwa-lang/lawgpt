import type { Application, RuleResult } from "./types";
// @implements R-11
export function r11(app: Application): RuleResult {
  const hasBusinessLicense = app.hasBusinessLicense === true;
  const applies = true;
  const pass = hasBusinessLicense;
  const reason = pass
    ? "A separate City of Alhambra business license is provided for the home occupation."
    : "No separate City of Alhambra business license is provided. One is required for each home occupation unless staff verifies that no license is required.";
  return { requirementId: "R-11", citation: "§23.22.170(D)", applies, pass, reason };
}
