import type { Application, RuleResult } from "./types";
// @implements R-28
export function r28(app: Application): RuleResult {
  const changesFireOrOccupancyClass = app.changesFireOrOccupancyClass === true;
  const applies = true;
  const pass = !changesFireOrOccupancyClass;
  const reason = pass
    ? "Activities, equipment, and materials do not change the premises' fire safety or occupancy classifications."
    : "Activities, equipment, or materials change the premises' fire safety or occupancy classifications. No such change is allowed.";
  return { requirementId: "R-28", citation: "§23.22.170(E)(8)", applies, pass, reason };
}
