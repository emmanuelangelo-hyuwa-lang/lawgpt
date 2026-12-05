import type { Application, RuleResult } from "./types";
// @implements R-19
export function r19(app: Application): RuleResult {
  const roomsUsed = Number(app.roomsUsed ?? 0);
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;
  const applies = true;
  const pass = roomsUsed <= 1 && floorAreaPercentOfFloor <= 25 && floorAreaSqFt <= 100 && (!activitiesOutsideUnit || outsideActivityIsCraftOrLimitedStorage);
  const issues: string[] = [];
  if (!(roomsUsed <= 1)) issues.push(`Rooms used: ${roomsUsed}. Limit is 1.`);
  if (!(floorAreaPercentOfFloor <= 25)) issues.push(`Area used: ${floorAreaPercentOfFloor}% of one floor. Limit is 25%.`);
  if (!(floorAreaSqFt <= 100)) issues.push(`Area used: ${floorAreaSqFt} sq ft. Limit is 100 sq ft.`);
  if (activitiesOutsideUnit && !outsideActivityIsCraftOrLimitedStorage) issues.push("Activities outside the unit must be craft activities or limited storage.");
  const reason = pass ? "The home occupation meets the room, floor-area, and outside-activity limits." : issues.join(" ");
  return { requirementId: "R-19", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
