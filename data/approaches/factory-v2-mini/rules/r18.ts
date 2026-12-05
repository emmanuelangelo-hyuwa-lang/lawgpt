import type { Application, RuleResult } from "./types";
// @implements R-18
export function r18(app: Application): RuleResult {
  const storesHazardousMaterials = app.storesHazardousMaterials === true;
  const applies = true;
  const pass = !storesHazardousMaterials;
  const reason = pass
    ? "No prohibited hazardous material storage or use was reported."
    : "Hazardous materials are stored or used. No storage or use is allowed beyond ordinary household amounts.";
  return { requirementId: "R-18", citation: "§23.22.170(E)(8)", applies, pass, reason };
}
