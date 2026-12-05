// Written by the factory from a template (not by the LLM). Do not edit by hand.
import type { Application, RuleResult } from "./types";
import { r01 } from "./r01";
import { r02 } from "./r02";
import { r03 } from "./r03";
import { r04 } from "./r04";
import { r05 } from "./r05";
import { r06 } from "./r06";
import { r07 } from "./r07";
import { r08 } from "./r08";
import { r09 } from "./r09";
import { r10 } from "./r10";
import { r11 } from "./r11";
import { r12 } from "./r12";
import { r13 } from "./r13";
import { r14 } from "./r14";
import { r15 } from "./r15";
import { r16 } from "./r16";
import { r17 } from "./r17";
import { r18 } from "./r18";
import { r19 } from "./r19";
import { r20 } from "./r20";
import { r21 } from "./r21";
import { r22 } from "./r22";
import { r23 } from "./r23";
import { r24 } from "./r24";
import { r25 } from "./r25";
import { r26 } from "./r26";
import { r27 } from "./r27";
import { r28 } from "./r28";
import { r29 } from "./r29";
import { r30 } from "./r30";
import { r31 } from "./r31";
import { r32 } from "./r32";
import { r33 } from "./r33";
import { r34 } from "./r34";

const RULES = [r01, r02, r03, r04, r05, r06, r07, r08, r09, r10, r11, r12, r13, r14, r15, r16, r17, r18, r19, r20, r21, r22, r23, r24, r25, r26, r27, r28, r29, r30, r31, r32, r33, r34];
const OVERRIDES: Record<string, string[]> = {}; // exceptionId -> requirement ids it waives
/** Requirements no application field can fail: never counted as met, always listed for staff. */
export const VERIFY: { requirementId: string; citation: string; summary: string }[] = [
  {
    "requirementId": "R-01",
    "citation": "§23.22.170(B)",
    "summary": "This section applies to home occupations in any residential unit in the city regardless of the zoning designation."
  },
  {
    "requirementId": "R-02",
    "citation": "§23.22.170(C)(1)",
    "summary": "Family day care operations must comply with § 23.22.140."
  },
  {
    "requirementId": "R-03",
    "citation": "§23.22.170(C)(2)",
    "summary": "Short-term rental operations must comply with Chapter 5.92."
  },
  {
    "requirementId": "R-06",
    "citation": "§23.22.170(C)(3)(c)",
    "summary": "A microenterprise home kitchen operation must comply with Chapter 18.02."
  }
];

export function review(app: Application) {
  const results: RuleResult[] = RULES.map((r) => r(app));
  const waived = new Set<string>();
  for (const res of results) if (res.applies && OVERRIDES[res.requirementId]) OVERRIDES[res.requirementId].forEach((id) => waived.add(id));
  const issues = results.filter((r) => r.applies && !r.pass && !waived.has(r.requirementId));
  const decision = issues.length === 0 ? "approved" : "corrections_needed";
  const head = decision === "approved" ? "Decision: Approved" : `Decision: Corrections needed (${issues.length} issue${issues.length > 1 ? "s" : ""})`;
  const body = issues.map((r, i) => `${i + 1}. ${r.reason} (${r.citation})`).join("\n");
  const staff = ["Not checked automatically (staff must verify):", ...VERIFY.map((v) => `- ${v.summary} (${v.citation})`)].join("\n");
  const letter = [head, body, VERIFY.length ? staff : "", `Checked against Alhambra Municipal Code §23.22.170 Home Occupations, version v1. 30 requirements checked automatically, verified by 144 tests; 4 listed above for staff to verify.`].filter(Boolean).join("\n\n");
  return { decision, results, issues, verify: VERIFY, letter };
}
