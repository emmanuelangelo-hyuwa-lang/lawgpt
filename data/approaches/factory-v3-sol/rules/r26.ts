import type { Application, RuleResult } from "./types";
// @implements R-26
export function r26(app: Application): RuleResult {
  const applies = true;
  const pass = true;
  const reason = "Sales by mail, telephone, internet, or other electronic communication are permitted; no sales channel is specified for assessment.";
  return { requirementId: "R-26", citation: "§23.22.170(E)(7)", applies, pass, reason };
}
