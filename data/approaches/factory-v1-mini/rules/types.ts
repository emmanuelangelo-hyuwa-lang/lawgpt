export type Application = Record<string, string | number | boolean>;
export type RuleResult = { requirementId: string; citation: string; applies: boolean; pass: boolean; reason: string };
