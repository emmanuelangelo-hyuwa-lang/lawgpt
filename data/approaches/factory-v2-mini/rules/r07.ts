import type { Application, RuleResult } from "./types";
// @implements R-07
export function r07(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const hasBusinessLicense = app.hasBusinessLicense === true;

  const applicable = useCategory !== "general";
  const pass = !applicable || hasBusinessLicense;

  let reason: string;
  if (!applicable) {
    reason = "General use is not subject to this requirement.";
  } else if (hasBusinessLicense) {
    reason = "Required City of Alhambra business license is on file.";
  } else {
    reason = "Non-general home occupation: 1 City of Alhambra business license required. Limit is 1.";
  }

  return {
    requirementId: "R-07",
    citation: "§23.22.170(D)",
    applies: applicable,
    pass,
    reason,
  };
}
