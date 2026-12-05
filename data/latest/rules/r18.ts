import type { Application, RuleResult } from "./types";
// @implements R-18
export function r18(app: Application): RuleResult {
  const roomsUsed = Number(app.roomsUsed ?? 0);
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;
  const applies = true;
  const pass = roomsUsed <= 1 && floorAreaSqFt <= 100 && floorAreaPercentOfFloor <= 25 && (!activitiesOutsideUnit || outsideActivityIsCraftOrLimitedStorage);
  const failures: string[] = [];
  if (!(roomsUsed <= 1)) failures.push(`Rooms used: ${roomsUsed}. Limit is 1.`);
  if (!(floorAreaSqFt <= 100)) failures.push(`Floor area: ${floorAreaSqFt} square feet. Limit is 100 square feet.`);
  if (!(floorAreaPercentOfFloor <= 25)) failures.push(`Floor area used: ${floorAreaPercentOfFloor}%. Limit is 25%.`);
  if (activitiesOutsideUnit && !outsideActivityIsCraftOrLimitedStorage) failures.push("Activities occur outside the unit. Only craft activities or limited storage are allowed outside.");
  const reason = pass ? "The home occupation meets the room, floor area, and outside activity limits." : failures.join(" ");
  return { requirementId: "R-18", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
