import type { Application, RuleResult } from "./types";
// @implements R-13
export function r13(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const nonResidentWorkers = Number(app.nonResidentWorkers ?? 0);

  const applies = useCategory !== "cottage_food";
  const pass = applies ? nonResidentWorkers <= 0 : true;

  const reason = !applies
    ? "Cottage food operations are excepted from this worker limit."
    : pass
      ? "No non-resident workers are reported."
      : `Non-resident workers: ${nonResidentWorkers}. Limit is 0.`;

  return { requirementId: "R-13", citation: "§23.22.170(E)(5)", applies, pass, reason };
}
