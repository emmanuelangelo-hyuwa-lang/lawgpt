import type { Application, RuleResult } from "./types";
// @implements R-17
export function r17(app: Application): RuleResult {
  const changesFireOrOccupancyClass = app.changesFireOrOccupancyClass === true;
  const applies = true;
  const pass = changesFireOrOccupancyClass === false;
  const reason = pass
    ? "The premises do not change fire safety or occupancy classifications."
    : "Fire safety or occupancy classifications change. This is not allowed.";
  return { requirementId: "R-17", citation: "§23.22.170(E)(8)", applies, pass, reason };
}
