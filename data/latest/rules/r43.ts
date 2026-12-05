import type { Application, RuleResult } from "./types";
// @implements R-43
export function r43(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const cottageFoodFteEmployees = Number(app.cottageFoodFteEmployees ?? 0);
  const applies = useCategory === "cottage_food";
  const pass = !applies || cottageFoodFteEmployees <= 1;
  const reason = !applies
    ? "This requirement does not apply to this use."
    : pass
      ? "Cottage food employees are within the limit of 1 FTE."
      : `Cottage food employees: ${cottageFoodFteEmployees} FTE. Limit is 1 FTE.`;
  return { requirementId: "R-43", citation: "§23.22.170(F)(3)", applies, pass, reason };
}
