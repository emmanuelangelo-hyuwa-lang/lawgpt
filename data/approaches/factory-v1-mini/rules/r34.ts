import type { Application, RuleResult } from "./types";
// @implements R-34
export function r34(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "admin_for_prohibited_use";
  const pass = !applies || useCategory !== "admin_for_prohibited_use";
  const reason = applies
    ? "Administrative activities associated with the primary prohibited use are not allowed at the residence."
    : "No prohibited-use administrative activities identified.";
  return { requirementId: "R-34", citation: "§23.22.170(G)(2)(b)", applies, pass, reason };
}
