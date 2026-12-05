import type { Application, RuleResult } from "./types";
// @implements R-18
export function r18(app: Application): RuleResult {
  const storesHazardousMaterials = app.storesHazardousMaterials === true;
  const applies = true;
  const pass = !storesHazardousMaterials;
  const reason = pass
    ? "No toxic or hazardous materials are reported beyond ordinary household amounts."
    : "Toxic or hazardous materials are reported. Not allowed beyond ordinary household amounts.";
  return { requirementId: "R-18", citation: "§23.22.170(E)(8)", applies, pass, reason };
}
