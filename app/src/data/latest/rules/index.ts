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
import { r35 } from "./r35";
import { r36 } from "./r36";
import { r37 } from "./r37";
import { r38 } from "./r38";
import { r39 } from "./r39";
import { r40 } from "./r40";
import { r41 } from "./r41";
import { r42 } from "./r42";
import { r43 } from "./r43";
import { r44 } from "./r44";
import { r45 } from "./r45";
import { r46 } from "./r46";
import { r47 } from "./r47";
import { r48 } from "./r48";
import { r49 } from "./r49";
import { r50 } from "./r50";
import { r51 } from "./r51";
import { r52 } from "./r52";
import { r53 } from "./r53";
import { r54 } from "./r54";
import { r55 } from "./r55";
import { r56 } from "./r56";
import { r57 } from "./r57";

const RULES = [r01, r02, r03, r04, r05, r06, r07, r08, r09, r10, r11, r12, r13, r14, r15, r16, r17, r18, r19, r20, r21, r22, r23, r24, r25, r26, r27, r28, r29, r30, r31, r32, r33, r34, r35, r36, r37, r38, r39, r40, r41, r42, r43, r44, r45, r46, r47, r48, r49, r50, r51, r52, r53, r54, r55, r56, r57];
const OVERRIDES: Record<string, string[]> = {"R-02":["R-01","R-05","R-06","R-07","R-08","R-09","R-10","R-11","R-12","R-13","R-14","R-16","R-17","R-18","R-19","R-20","R-21","R-23","R-24","R-25","R-26","R-28","R-29","R-30","R-31","R-32","R-33","R-34","R-35","R-36","R-38","R-39","R-40","R-41","R-42","R-43","R-44","R-45","R-46","R-47","R-48","R-49","R-51","R-53","R-54","R-55","R-56","R-57"],"R-03":["R-01","R-05","R-06","R-07","R-08","R-09","R-10","R-11","R-12","R-13","R-14","R-16","R-17","R-18","R-19","R-20","R-21","R-23","R-24","R-25","R-26","R-28","R-29","R-30","R-31","R-32","R-33","R-34","R-35","R-36","R-38","R-39","R-40","R-41","R-42","R-43","R-44","R-45","R-46","R-47","R-48","R-49","R-51","R-53","R-54","R-55","R-56","R-57"],"R-04":["R-11","R-12","R-13","R-14","R-16","R-17","R-18","R-19","R-20","R-21","R-23","R-24","R-25","R-28","R-29","R-30","R-31","R-32","R-33","R-34","R-35","R-36","R-38"],"R-15":["R-14"],"R-22":["R-21"],"R-27":["R-25"],"R-37":["R-36"],"R-50":["R-49"],"R-52":["R-51"]}; // exceptionId -> requirement ids it waives
/** Requirements no application field can fail: never counted as met, always listed for staff. */
export const VERIFY: { requirementId: string; citation: string; summary: string }[] = [
  {
    "requirementId": "R-05",
    "citation": "§23.22.170(C)(1)",
    "summary": "Family day care operations must comply with section 23.22.140."
  },
  {
    "requirementId": "R-06",
    "citation": "§23.22.170(C)(2)",
    "summary": "Short-term rental operations must comply with Chapter 5.92."
  },
  {
    "requirementId": "R-09",
    "citation": "§23.22.170(C)(3)(b)",
    "summary": "Microenterprise home kitchens must not use other outdoor advertising displays, which the available fields do not specifically identify."
  },
  {
    "requirementId": "R-10",
    "citation": "§23.22.170(C)(3)(c)",
    "summary": "Microenterprise home kitchens must comply with Chapter 18.02."
  },
  {
    "requirementId": "R-12",
    "citation": "§23.22.170(E)(1)",
    "summary": "The unit must maintain its residential appearance, which is not independently described by the available fields."
  },
  {
    "requirementId": "R-26",
    "citation": "§23.22.170(E)(7)",
    "summary": "Sales by mail, telephone, internet, or other electronic communication are permitted, but no field identifies the sales channel."
  },
  {
    "requirementId": "R-29",
    "citation": "§23.22.170(E)(8)",
    "summary": "The occupation must not use utilities different from those normally provided for residential use."
  },
  {
    "requirementId": "R-32",
    "citation": "§23.22.170(E)(9)",
    "summary": "In a dwelling other than a detached single-unit dwelling, prohibited nuisances must not be perceptible outside the dwelling unit."
  },
  {
    "requirementId": "R-35",
    "citation": "§23.22.170(E)(11)",
    "summary": "The occupation must not generate traffic that creates a need for additional parking spaces."
  },
  {
    "requirementId": "R-40",
    "citation": "§23.22.170(F)(1)",
    "summary": "Cottage food operations must meet the health and safety standards applicable to their registration class."
  },
  {
    "requirementId": "R-41",
    "citation": "§23.22.170(F)(2)",
    "summary": "Direct sales from a cottage food operation must be limited to cottage food products."
  },
  {
    "requirementId": "R-46",
    "citation": "§23.22.170(F)(4)",
    "summary": "Cottage food kitchen equipment must be needed to produce products covered by registration."
  },
  {
    "requirementId": "R-47",
    "citation": "§23.22.170(F)(4)",
    "summary": "Cottage food equipment must not change the unit's residential character."
  },
  {
    "requirementId": "R-57",
    "citation": "§23.22.170(G)(2)(b)",
    "summary": "Administrative home occupations must not conduct the prohibited use's primary services, operations, or activities at the residence."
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
  const letter = [head, body, VERIFY.length ? staff : "", `Checked against Alhambra Municipal Code §23.22.170 Home Occupations, version v1. 43 requirements checked automatically, verified by 197 tests; 14 listed above for staff to verify.`].filter(Boolean).join("\n\n");
  return { decision, results, issues, verify: VERIFY, letter };
}
