import type { Application, RuleResult } from "./types";
// @implements R-01
export function r01(app: Application): RuleResult {
  const n = Number(app.nonResidentEmployees ?? 0);
  const pass = n <= 1;
  return { requirementId: "R-01", citation: "§1(A)", applies: true, pass,
    reason: pass ? "Non-resident employees within limit" : `Non-resident employees: ${n}. Limit is 1.` };
}
