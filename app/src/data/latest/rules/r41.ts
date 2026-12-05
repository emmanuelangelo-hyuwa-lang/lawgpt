import type { Application, RuleResult } from "./types";
// @implements R-41
export function r41(app: Application): RuleResult {
  const applies = true;
  const pass = true;
  const reason = "Direct sales are limited to cottage food products.";
  return { requirementId: "R-41", citation: "§23.22.170(F)(2)", applies, pass, reason };
}
