import type { Application, RuleResult } from "./types";
// @implements R-03
export function r03(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "short_term_rental";
  const pass = true;
  const reason = applies
    ? "Short-term rentals are exempt from this section."
    : "The short-term rental exemption does not apply to this use.";
  return { requirementId: "R-03", citation: "§23.22.170(C)", applies, pass, reason };
}
