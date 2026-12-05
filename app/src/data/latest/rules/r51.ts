import type { Application, RuleResult } from "./types";
// @implements R-51
export function r51(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const applies = true;
  const pass = useCategory !== "hotel_or_motel";
  const reason = pass
    ? "The proposed use is not a hotel or motel."
    : "The proposed use is a hotel or motel. Hotels and motels are prohibited home occupations.";
  return { requirementId: "R-51", citation: "§23.22.170(G)(1)(c)", applies, pass, reason };
}
