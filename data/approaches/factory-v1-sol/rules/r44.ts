import type { Application, RuleResult } from "./types";
// @implements R-44
export function r44(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const nonResidentWorkers = Number(app.nonResidentWorkers ?? 0);
  const applies = useCategory === "cottage_food";
  const pass = !applies || nonResidentWorkers === 0;
  const reason = !applies
    ? "This restriction applies only to cottage food operations."
    : pass
      ? "No nonresident workers are used beyond the separately counted cottage food employee."
      : `Nonresident workers beyond the separately counted cottage food employee: ${nonResidentWorkers}. Limit is 0.`;
  return { requirementId: "R-44", citation: "§23.22.170(F)(3)", applies, pass, reason };
}
