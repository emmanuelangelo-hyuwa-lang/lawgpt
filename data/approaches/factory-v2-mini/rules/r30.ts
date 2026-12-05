import type { Application, RuleResult } from "./types";
// @implements R-30
export function r30(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applicable = useCategory === "hotel_or_motel";
  const pass = !applicable || useCategory !== "hotel_or_motel";
  const applies = applicable;
  const reason = applies
    ? pass
      ? "Not a hotel or motel use."
      : "Hotels and motels are not permitted as home occupations, except for short-term rentals."
    : "This rule does not apply.";
  return { requirementId: "R-30", citation: "§23.22.170(G)(1)(c)", applies, pass, reason };
}
