import type { Application, RuleResult } from "./types";
// @implements R-26
export function r26(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const cottageFoodFteEmployees = Number(app.cottageFoodFteEmployees ?? 0);

  const applies = useCategory === "cottage_food";
  const compliant = !applies || cottageFoodFteEmployees <= 1;
  const pass = compliant;

  let reason: string;
  if (!applies) {
    reason = "Not a cottage food operation.";
  } else if (pass) {
    reason = "Cottage food employee limit met.";
  } else {
    reason = `Cottage food FTE employees: ${cottageFoodFteEmployees}. Limit is 1.`;
  }

  return { requirementId: "R-26", citation: "§23.22.170(F)(3)", applies, pass, reason };
}
