import type { Application, RuleResult } from "./types";
// @implements R-32
export function r32(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applicable = useCategory !== "general";
  const applies = useCategory === "personal_service";
  const pass = !applies || useCategory !== "personal_service";
  const reason = !applies
    ? "This rule does not apply to your use category."
    : pass
      ? "Allowed: this personal service is a permitted repair-type exception."
      : "Personal services are not allowed. Only photographers, shoe and luggage repair, clothes repair and fitting, and similar repair services are allowed.";
  return { requirementId: "R-32", citation: "§23.22.170(G)(1)(e)", applies, pass, reason };
}
