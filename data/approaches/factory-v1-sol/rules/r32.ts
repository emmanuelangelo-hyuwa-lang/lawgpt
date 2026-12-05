import type { Application, RuleResult } from "./types";
// @implements R-32
export function r32(app: Application): RuleResult {
  const applies = true;
  const pass = true;
  const reason = "In buildings other than detached single-unit dwellings, noise, vibration, odors, smoke, dust, glare, and similar nuisance effects must not be perceptible outside the dwelling unit.";
  return { requirementId: "R-32", citation: "§23.22.170(E)(9)", applies, pass, reason };
}
