// Written by the factory from a template (not by the LLM). SAMPLE version.
import type { Application, RuleResult } from "./types";
import { r01 } from "./r01";
import { r02 } from "./r02";

const RULES = [r01, r02];
const OVERRIDES: Record<string, string[]> = {}; // exceptionId -> requirement ids it waives

export function review(app: Application) {
  const results: RuleResult[] = RULES.map((r) => r(app));
  const waived = new Set<string>();
  for (const res of results) if (res.applies && OVERRIDES[res.requirementId]) OVERRIDES[res.requirementId].forEach((id) => waived.add(id));
  const issues = results.filter((r) => r.applies && !r.pass && !waived.has(r.requirementId));
  const decision = issues.length === 0 ? "approved" : "corrections_needed";
  const head = decision === "approved" ? "Decision: Approved" : `Decision: Corrections needed (${issues.length} issue${issues.length > 1 ? "s" : ""})`;
  const body = issues.map((r, i) => `${i + 1}. ${r.reason} (${r.citation})`).join("\n");
  const letter = [head, body, `Checked against SAMPLE Home Occupation Ordinance, version v1. ${RULES.length} requirements.`].filter(Boolean).join("\n");
  return { decision, results, letter };
}
