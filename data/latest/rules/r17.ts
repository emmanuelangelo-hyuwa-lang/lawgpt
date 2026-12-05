import type { Application, RuleResult } from "./types";
// @implements R-17
export function r17(app: Application): RuleResult {
  const roomsUsed = Number(app.roomsUsed ?? 0);
  const applies = true;
  const pass = roomsUsed <= 1;
  const reason = pass
    ? "The home occupation uses no more than one room."
    : `Rooms used: ${roomsUsed}. Limit is 1.`;
  return { requirementId: "R-17", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
