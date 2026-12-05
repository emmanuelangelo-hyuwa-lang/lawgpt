import type { Application, RuleResult } from "./types";
// @implements R-54
export function r54(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = true;
  const pass = useCategory !== "personal_service";
  const reason = pass
    ? "The proposed use is not a prohibited personal service."
    : "The proposed use is a personal service. Personal services are prohibited as home occupations.";
  return { requirementId: "R-54", citation: "§23.22.170(G)(1)(e)", applies, pass, reason };
}
