import type { Application, RuleResult } from "./types";
// @implements R-13
export function r13(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const nonResidentWorkers = Number(app.nonResidentWorkers ?? 0);

  const applicable = useCategory !== "cottage_food";
  const compliant = useCategory === "cottage_food" || nonResidentWorkers <= 0;
  const applies = applicable;
  const pass = !applies || compliant;

  let reason: string;
  if (!applies) {
    reason = "Cottage food operations are excepted from this rule.";
  } else if (pass) {
    reason = "No non-resident workers are listed.";
  } else {
    reason = `Non-resident workers: ${nonResidentWorkers}. Limit is 0.`;
  }

  return { requirementId: "R-13", citation: "§23.22.170(E)(5)", applies, pass, reason };
}
