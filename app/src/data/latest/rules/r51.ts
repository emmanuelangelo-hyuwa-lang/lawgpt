import type { Application, RuleResult } from "./types";
// @implements R-51
export function r51(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = useCategory === "hotel_or_motel" || useCategory === "short_term_rental";
  const pass = !applies;
  const reason = applies
    ? "Hotels, motels, and short-term rentals are prohibited as home occupations."
    : "The proposed use is not a hotel, motel, or short-term rental.";
  return { requirementId: "R-51", citation: "§23.22.170(G)(1)(c)", applies, pass, reason };
}
