import type { Application, RuleResult } from "./types";
// @implements R-02
export function r02(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "family_day_care";
  const pass = true;
  const reason = applies
    ? "Family day care operations are exempt from this section."
    : "The family day care exemption does not apply to this use.";
  return { requirementId: "R-02", citation: "§23.22.170(C)", applies, pass, reason };
}
