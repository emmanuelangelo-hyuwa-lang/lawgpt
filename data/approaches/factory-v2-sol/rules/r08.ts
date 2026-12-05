import type { Application, RuleResult } from "./types";
// @implements R-08
export function r08(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const exteriorSigns = app.exteriorSigns === true;
  const otherExteriorIndication = app.otherExteriorIndication === true;
  const applies = useCategory === "microenterprise_home_kitchen";
  const pass = !applies || (!exteriorSigns && !otherExteriorIndication);
  const reason = !applies
    ? "This requirement applies only to microenterprise home kitchens."
    : pass
      ? "No exterior advertising signs or other outdoor advertising displays are posted."
      : `Exterior advertising signs: ${exteriorSigns ? "present" : "absent"}; other outdoor advertising displays: ${otherExteriorIndication ? "present" : "absent"}. Neither is allowed for a microenterprise home kitchen.`;
  return { requirementId: "R-08", citation: "§23.22.170(C)(3)(b)", applies, pass, reason };
}
