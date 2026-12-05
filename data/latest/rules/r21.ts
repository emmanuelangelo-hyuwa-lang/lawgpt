import type { Application, RuleResult } from "./types";
// @implements R-21
export function r21(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const nonResidentWorkers = Number(app.nonResidentWorkers ?? 0);
  const applies = useCategory !== "cottage_food";
  const pass = !applies || nonResidentWorkers === 0;
  const reason = !applies
    ? "This worker residency requirement does not apply to cottage food operations."
    : pass
      ? "All workers at the home occupation reside in the dwelling."
      : `Non-resident workers: ${nonResidentWorkers}. The permitted number is 0.`;
  return { requirementId: "R-21", citation: "§23.22.170(E)(5)", applies, pass, reason };
}
