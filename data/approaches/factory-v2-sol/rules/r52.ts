import type { Application, RuleResult } from "./types";
// @implements R-52
export function r52(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "short_term_rental";
  const pass = true;
  const reason = applies
    ? "Short-term rentals are excepted from the hotel and motel prohibition."
    : "The short-term rental exception does not apply to this use.";
  return { requirementId: "R-52", citation: "§23.22.170(G)(1)(c)", applies, pass, reason };
}
