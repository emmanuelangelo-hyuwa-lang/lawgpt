import type { Application, RuleResult } from "./types";
// @implements R-20
export function r20(app: Application): RuleResult {
  const exteriorStorage = app.exteriorStorage === true;
  const applies = true;
  const pass = !exteriorStorage;
  const reason = pass
    ? "No exterior storage of materials, supplies, or equipment."
    : "Materials, supplies, or equipment are stored outside. No exterior storage is allowed.";
  return { requirementId: "R-20", citation: "§23.22.170(E)(4)", applies, pass, reason };
}
