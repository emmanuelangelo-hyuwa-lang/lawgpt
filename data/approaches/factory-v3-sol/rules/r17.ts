import type { Application, RuleResult } from "./types";
// @implements R-17
export function r17(app: Application): RuleResult {
  const roomsUsed = Number(app.roomsUsed ?? 0);
  const activitiesOutsideUnit = app.activitiesOutsideUnit === true;
  const outsideActivityIsCraftOrLimitedStorage = app.outsideActivityIsCraftOrLimitedStorage === true;
  const floorAreaSqFt = Number(app.floorAreaSqFt ?? 0);
  const floorAreaPercentOfFloor = Number(app.floorAreaPercentOfFloor ?? 0);
  const applies = true;
  const permittedOutsideActivity = activitiesOutsideUnit && outsideActivityIsCraftOrLimitedStorage;
  const roomsComply = roomsUsed <= 1 || permittedOutsideActivity;
  const outsideComplies = !activitiesOutsideUnit || outsideActivityIsCraftOrLimitedStorage;
  const areaComplies = floorAreaSqFt <= 100;
  const percentComplies = floorAreaPercentOfFloor <= 25;
  const pass = roomsComply && outsideComplies && areaComplies && percentComplies;
  const failures: string[] = [];
  if (!roomsComply) failures.push(`Rooms used: ${roomsUsed}. Limit is 1 unless the outside craft or limited-storage exception applies.`);
  if (!outsideComplies) failures.push("Outside activities must be craft activities or limited storage.");
  if (!areaComplies) failures.push(`Floor area: ${floorAreaSqFt} sq ft. Limit is 100 sq ft.`);
  if (!percentComplies) failures.push(`Floor area percentage: ${floorAreaPercentOfFloor}%. Limit is 25%.`);
  const reason = pass
    ? "The home occupation meets the room, outside-activity, and floor-area limits."
    : failures.join(" ");
  return { requirementId: "R-17", citation: "§23.22.170(E)(3)", applies, pass, reason };
}
