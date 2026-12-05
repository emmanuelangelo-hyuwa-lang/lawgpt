import type { Application, RuleResult } from "./types";
// @implements R-05
export function r05(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const exteriorSigns = app.exteriorSigns === true;

  const applicable = useCategory === "microenterprise_home_kitchen";
  const pass = !applicable || !exteriorSigns;
  const applies = applicable;

  let reason: string;
  if (!applies) {
    reason = "This rule does not apply to this use category.";
  } else if (pass) {
    reason = "No exterior advertising signs are shown.";
  } else {
    reason = "Exterior signage is shown. Microenterprise home kitchen operations may not post outdoor advertising signs.";
  }

  return { requirementId: "R-05", citation: "§23.22.170(C)(3)(b)", applies, pass, reason };
}
