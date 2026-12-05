import type { Application, RuleResult } from "./types";
// @implements R-08
export function r08(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const exteriorSigns = app.exteriorSigns === true;
  const applies = useCategory === "microenterprise_home_kitchen";
  const pass = !applies || !exteriorSigns;
  const reason = !applies
    ? "This signage restriction does not apply to your use category."
    : pass
      ? "No exterior advertising signage is posted for the microenterprise home kitchen."
      : "Exterior advertising signage is posted. Microenterprise home kitchens must not post advertising signage or outdoor advertising displays.";
  return { requirementId: "R-08", citation: "§23.22.170(C)(3)(b)", applies, pass, reason };
}
