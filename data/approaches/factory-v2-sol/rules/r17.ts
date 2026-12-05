import type { Application, RuleResult } from "./types";
// @implements R-17
export function r17(app: Application): RuleResult {
  const roomsUsed = Number(app.roomsUsed ?? 0);
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const applies = true;
  const pass = roomsUsed <= 1 && !activitiesOutsideUnit && floorAreaPercentOfFloor <= 25 && floorAreaSqFt <= 100;
  const failures: string[] = [];
  if (!(roomsUsed <= 1)) failures.push(`Rooms used: ${roomsUsed}. Limit is 1.`);
  if (activitiesOutsideUnit) failures.push("Activities occur outside the dwelling unit. All activities must remain inside.");
  if (!(floorAreaPercentOfFloor <= 25)) failures.push(`Floor area used: ${floorAreaPercentOfFloor}%. Limit is 25%.`);
  if (!(floorAreaSqFt <= 100)) failures.push(`Floor area used: ${floorAreaSqFt} sq ft. Limit is 100 sq ft.`);
  const reason = pass
    ? "The home occupation stays within one room inside the dwelling and meets both floor area limits."
    : failures.join(" ");
  return { requirementId: "R-17", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
