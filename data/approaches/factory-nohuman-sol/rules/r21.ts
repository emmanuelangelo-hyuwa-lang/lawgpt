import type { Application, RuleResult } from "./types";
// @implements R-21
export function r21(app: Application): RuleResult {
  const nonResidentWorkers = Number(app.nonResidentWorkers ?? 0);
  const cottageFoodFteEmployees = Number(app.cottageFoodFteEmployees ?? 0);
  const applies = true;
  const pass = nonResidentWorkers === 0 && cottageFoodFteEmployees === 0;
  const reason = pass
    ? "The worker residency requirement is satisfied."
    : `Non-resident workers: ${nonResidentWorkers}; cottage food employees: ${cottageFoodFteEmployees} FTE. Both must be 0.`;
  return { requirementId: "R-21", citation: "§23.22.170(E)(5)", applies, pass, reason };
}
