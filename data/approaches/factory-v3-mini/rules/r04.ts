import type { Application, RuleResult } from "./types";
// @implements R-04
export function r04(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const hasCountyHealthPermit = app.hasCountyHealthPermit === true;

  const applicable = useCategory === "microenterprise_home_kitchen";
  const pass = !applicable || hasCountyHealthPermit;

  const applies = applicable;
  const reason = pass
    ? (applicable
        ? "County health permit confirmed for the microenterprise home kitchen operation."
        : "This requirement does not apply to the selected use category.")
    : "Microenterprise home kitchen operation: no County health permit on file. A permit is required.";

  return { requirementId: "R-04", citation: "§23.22.170(C)(3)(a)", applies, pass, reason };
}
