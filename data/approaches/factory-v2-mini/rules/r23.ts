import type { Application, RuleResult } from "./types";
// @implements R-23
export function r23(app: Application): RuleResult {
  const useCategory = String(app.useCategory ?? "general");
  const exteriorSigns = app.exteriorSigns === true;

  const applicable = useCategory === "general";
  const compliant = useCategory !== "general" || exteriorSigns === false;
  const pass = !applicable || compliant;

  let reason: string;
  if (!applicable) {
    reason = "Not a home occupation.";
  } else if (pass) {
    reason = "No exterior signs shown for the home occupation.";
  } else {
    reason = "Exterior signs are not permitted for a home occupation.";
  }

  return { requirementId: "R-23", citation: "§23.22.170(E)(13)", applies: applicable, pass, reason };
}
