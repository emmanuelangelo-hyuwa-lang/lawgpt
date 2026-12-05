import type { Application, RuleResult } from "./types";
// @implements R-11
export function r11(app: Application): RuleResult {
  const roomsUsed = Number(app.roomsUsed ?? 0);
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);

  const applies = true;
  const pass = roomsUsed <= 1 && floorAreaPercentOfFloor <= 25 && floorAreaSqFt <= 100;

  const reason = pass
    ? "Meets the one-room and size limits."
    : `Rooms used: ${roomsUsed}. Floor area: ${floorAreaSqFt} sq ft and ${floorAreaPercentOfFloor}% of the floor. Limit is 1 room, 100 sq ft, and 25%.`;

  return { requirementId: "R-11", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
