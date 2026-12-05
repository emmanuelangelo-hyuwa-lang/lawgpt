import type { Application, RuleResult } from "./types";
// @implements R-30
export function r30(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applicable = useCategory === "hotel_or_motel" || useCategory === "short_term_rental";
  const pass = useCategory !== "hotel_or_motel";
  const applies = applicable;
  const reason = pass
    ? (useCategory === "short_term_rental"
        ? "Short-term rental use is allowed."
        : "Use category is not a hotel or motel."
      )
    : "Hotels and motels are not permitted as home occupations. Limit is short-term rentals only.";
  return { requirementId: "R-30", citation: "§23.22.170(G)(1)(c)", applies, pass, reason };
}
