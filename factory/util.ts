import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type Field = { name: string; label: string; type: "string" | "integer" | "number" | "boolean"; unit?: string; help?: string; options?: string[] };

export const readJson = <T = any>(p: string): T => JSON.parse(readFileSync(p, "utf8"));
export const writeJson = (p: string, v: unknown) => writeFileSync(p, JSON.stringify(v, null, 2) + "\n");
export const loadPrompt = (name: string) => readFileSync(join("factory", "prompts", `${name}.md`), "utf8");
export const loadFields = (): Field[] => readJson("contracts/fields.json").fields;

/** Run fn over items with at most n in flight, keeping order. */
export async function mapLimit<T, R>(items: T[], n: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

/** Lowercase, drop quote marks, collapse whitespace (for comparing quotes with clause text). */
export const norm = (s: string) => s.toLowerCase().replace(/[“”"'‘’`]/g, "").replace(/\s+/g, " ").trim();

const stripStrings = (logic: string) => logic.replace(/'[^']*'|"[^"]*"/g, "''");

/** Identifiers used in a logic expression (field names), excluding true/false/null. */
export function identifiers(logic: string): string[] {
  const ids = stripStrings(logic).match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
  return [...new Set(ids.filter((i) => !["true", "false", "null", "undefined"].includes(i)))];
}

/** Numeric literals in a logic expression, i.e. the thresholds. */
export function thresholds(logic: string): string[] {
  const nums = stripStrings(logic).match(/(?<![A-Za-z_])\d+(?:\.\d+)?/g) ?? [];
  return [...new Set(nums)];
}
