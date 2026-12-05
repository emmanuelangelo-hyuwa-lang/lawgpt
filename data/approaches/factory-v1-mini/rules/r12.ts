import type { Application, RuleResult } from "./types";
// @implements R-12
export function r12(app: Application): RuleResult {
  const exteriorStorage = app.exteriorStorage === true;
  const applies = true;
  const pass = !exteriorStorage;
  const reason = pass
    ? "No exterior storage of materials, supplies, or equipment."
    : "Exterior storage is present. No exterior storage is allowed.";
  return { requirementId: "R-12", citation: "§23.22.170(E)(4)", applies, pass, reason };
}
