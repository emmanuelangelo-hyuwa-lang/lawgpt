import type { Application, RuleResult } from "./types";
// @implements R-21
export function r21(app: Application): RuleResult {
  const nonResidentWorkers = Number(app.nonResidentWorkers ?? 0);
  const applies = true;
  const pass = nonResidentWorkers === 0;
  const reason = pass
    ? "No non-resident employees or independent contractors work at the home occupation."
    : `Non-resident employees or independent contractors: ${nonResidentWorkers}. Limit is 0.`;
  return { requirementId: "R-21", citation: "§23.22.170(E)(5)", applies, pass, reason };
}
