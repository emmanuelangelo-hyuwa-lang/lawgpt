import type { Application, RuleResult } from "./types";
// @implements R-30
export function r30(app: Application): RuleResult {
  const storesHazardousMaterials = app.storesHazardousMaterials === true;
  const applies = true;
  const pass = !storesHazardousMaterials;
  const reason = pass
    ? "No toxic or hazardous materials beyond customary dwelling types and quantities are reported."
    : "Toxic or hazardous materials beyond customary dwelling types or quantities are reported; only customary dwelling types and quantities are allowed.";
  return { requirementId: "R-30", citation: "§23.22.170(E)(8)", applies, pass, reason };
}
