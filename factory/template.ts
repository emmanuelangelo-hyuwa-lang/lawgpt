// rules/index.ts is written from this template by the factory, never by the LLM.
import type { Requirement } from "../contracts/types.js";

export function generateIndex(opts: { reqs: Requirement[]; lawTitle: string; lawVersion: string; testsVerified?: number }): string {
  const files = opts.reqs.map((r) => `r${r.id.slice(2)}`);
  const imports = files.map((f) => `import { ${f} } from "./${f}";`).join("\n");
  const overrides: Record<string, string[]> = {};
  for (const r of opts.reqs) if (r.kind === "exception" && r.overrides.length) overrides[r.id] = r.overrides;
  const footer =
    opts.testsVerified != null
      ? `Checked against ${opts.lawTitle}, version ${opts.lawVersion}. \${RULES.length} requirements, all verified by ${opts.testsVerified} tests.`
      : `Checked against ${opts.lawTitle}, version ${opts.lawVersion}. \${RULES.length} requirements.`;
  return `// Written by the factory from a template (not by the LLM). Do not edit by hand.
import type { Application, RuleResult } from "./types";
${imports}

const RULES = [${files.join(", ")}];
const OVERRIDES: Record<string, string[]> = ${JSON.stringify(overrides)}; // exceptionId -> requirement ids it waives

export function review(app: Application) {
  const results: RuleResult[] = RULES.map((r) => r(app));
  const waived = new Set<string>();
  for (const res of results) if (res.applies && OVERRIDES[res.requirementId]) OVERRIDES[res.requirementId].forEach((id) => waived.add(id));
  const issues = results.filter((r) => r.applies && !r.pass && !waived.has(r.requirementId));
  const decision = issues.length === 0 ? "approved" : "corrections_needed";
  const head = decision === "approved" ? "Decision: Approved" : \`Decision: Corrections needed (\${issues.length} issue\${issues.length > 1 ? "s" : ""})\`;
  const body = issues.map((r, i) => \`\${i + 1}. \${r.reason} (\${r.citation})\`).join("\\n");
  const letter = [head, body, \`${footer}\`].filter(Boolean).join("\\n");
  return { decision, results, letter };
}
`;
}

export const TYPES_TS = `export type Application = Record<string, string | number | boolean>;
export type RuleResult = { requirementId: string; citation: string; applies: boolean; pass: boolean; reason: string };
`;
