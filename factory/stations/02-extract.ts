// Station 2: Requirement Extractor (LLM). Clauses + fields -> Requirement[].
// Gate: schema valid (fields/quotes/logic checked) and every operative clause has at least 1 requirement.
import { join } from "node:path";
import { z } from "zod";
import type { Clause, Requirement } from "../../contracts/types.js";
import { logCatch } from "../catches.js";
import { callJSON } from "../llm.js";
import { identifiers, loadFields, loadPrompt, mapLimit, norm, readJson, writeJson } from "../util.js";
import type { Ctx, Station, StationResult } from "./types.js";

const KINDS = ["condition", "threshold", "exception", "definition", "procedure"] as const;

const Draft = z.object({
  key: z.string().min(1),
  clauseIds: z.array(z.string()).min(1),
  kind: z.enum(KINDS),
  summary: z.string().min(1),
  sourceQuote: z.string().min(1),
  fields: z.array(z.string()),
  logic: z.string().min(1),
  overrides: z.array(z.string()),
  ambiguity: z.object({ flagged: z.boolean(), question: z.string().nullable() }),
});
type Draft = z.infer<typeof Draft>;
const Out = z.object({ requirements: z.array(Draft) });

function makeSchema(clauses: Clause[], fieldNames: Set<string>, existingKeys: string[]) {
  const byId = new Map(clauses.map((c) => [c.id, c]));
  return Out.superRefine((o, ctx) => {
    const keys = new Set(existingKeys);
    const batchKeys = new Set(o.requirements.map((r) => r.key));
    const bad = (msg: string) => ctx.addIssue({ code: "custom", message: msg });
    for (const r of o.requirements) {
      if (keys.has(r.key)) bad(`duplicate key "${r.key}"`);
      keys.add(r.key);
      for (const id of r.clauseIds) if (!byId.has(id)) bad(`${r.key}: unknown clause id "${id}"`);
      for (const f of r.fields) if (!fieldNames.has(f)) bad(`${r.key}: "${f}" is not a field in fields.json`);
      for (const id of identifiers(r.logic)) if (!r.fields.includes(id)) bad(`${r.key}: logic uses "${id}" which is not in its fields list or fields.json`);
      const clauseText = norm(r.clauseIds.map((id) => byId.get(id)?.text ?? "").join(" "));
      if (!clauseText.includes(norm(r.sourceQuote))) bad(`${r.key}: sourceQuote is not copied exactly from clause text: "${r.sourceQuote.slice(0, 80)}"`);
      if (r.kind === "exception" && r.overrides.length === 0) bad(`${r.key}: exception must list overrides`);
      if (r.kind !== "exception" && r.overrides.length) bad(`${r.key}: only exceptions may have overrides`);
      for (const k of r.overrides) if (k !== "*" && !batchKeys.has(k) && !existingKeys.includes(k)) bad(`${r.key}: overrides unknown key "${k}"`);
      if (r.ambiguity.flagged && !r.ambiguity.question) bad(`${r.key}: flagged ambiguity needs a question`);
    }
  });
}

const ReviewOut = z.object({ ok: z.boolean(), problem: z.string(), correctedLogic: z.string().min(1), correctedFields: z.array(z.string()) });

/** Independent gate: a second agent re-reads each clause and checks the requirement's logic (applicability, limits, boundaries). */
async function reviewDrafts(drafts: Draft[], clauses: Clause[], fields: ReturnType<typeof loadFields>, fieldNames: Set<string>): Promise<string[]> {
  const byId = new Map(clauses.map((c) => [c.id, c]));
  // Snapshot the exceptions before any correction in this pass: reviews run concurrently, and a view that changed with timing
  // would make the run non-deterministic (and miss the cache).
  const exceptions = drafts.filter((x) => x.kind === "exception").map((x) => ({
    draft: x, fields: [...x.fields], waives: [...x.overrides],
    view: { citation: x.clauseIds.map((id) => byId.get(id)?.citation).join(", "), sourceQuote: x.sourceQuote, appliesWhen: x.logic },
  }));
  const chain = (id: string): string[] => {
    const out: string[] = [];
    for (let c = byId.get(id); c; c = c.parent ? byId.get(c.parent) : undefined) out.unshift(`${c.citation}: ${c.text}`);
    return out;
  };
  const system = loadPrompt("review-req");
  const failures: string[] = [];
  await mapLimit(drafts.filter((d) => d.logic.trim() !== "true"), 6, async (d) => {
    // Every clause the requirement cites (not only the first), with its parents, so a quote from a child clause is never judged
    // against its parent alone. Plus the exceptions elsewhere in the law that test the same facts, so a correction does not
    // forbid what another clause expressly permits.
    const clauseChain = [...new Set(d.clauseIds.flatMap(chain))];
    // Every exception in the law that does not already waive this requirement, not only those sharing fields: a correction
    // may add a field the original logic lacked.
    // Exceptions that already waive this requirement are handled by the override mechanism; showing them only invites the
    // reviewer to copy them into the rule (a redundant "correction" that would inflate the catch log).
    const relatedExceptions = exceptions.filter((x) => x.draft !== d && !x.waives.includes("*") && !x.waives.includes(d.key)).map((x) => x.view);
    // Deterministic applicability check: the clause (or a parent) names a category from a field's options, but the logic
    // never tests that field. Weak reviewers miss this; a pointed question does not.
    const ownText = d.clauseIds.flatMap(chain).join(" ").toLowerCase();
    const scopes = fields.filter((f) => f.options).flatMap((f) =>
      f.options!.filter((o) => ownText.includes(o.replaceAll("_", " ")) && !identifiers(d.logic).includes(f.name)).map((o) => `${f.name} == '${o}'`));
    const applicabilityHint = scopes.length
      ? `The clause text names ${scopes.map((x) => x.split("'")[1].replaceAll("_", " ")).join(", ")}, but the logic never tests ${[...new Set(scopes.map((x) => x.split(" ")[0]))].join(", ")}. If the clause governs only that kind of operation, the logic must be an implication (e.g. \`${scopes[0].replace("==", "!=")} || <compliance>\`); if it governs every application, say so and return ok.`
      : undefined;
    const view = {
      clauseChain, relatedExceptions, ...(applicabilityHint ? { applicabilityHint } : {}),
      kind: d.kind, sourceQuote: d.sourceQuote, fields: d.fields, logic: d.logic,
      fieldDefinitions: fields.map(({ name, type, unit, options }) => ({ name, type, unit, options })),
    };
    let note = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      const out = await callJSON(ReviewOut, system, JSON.stringify(view) + note, { station: "2-extract" });
      if (out.ok) return;
      // A "correction" that changes nothing is not a catch.
      if (out.correctedLogic.replace(/\s+/g, "") === d.logic.replace(/\s+/g, "")) return;
      const ids = identifiers(out.correctedLogic);
      const valid = ids.every((i) => fieldNames.has(i)) && out.correctedFields.every((f) => fieldNames.has(f)) && ids.every((i) => out.correctedFields.includes(i));
      if (!valid) { note = "\n\nYour correctedLogic must use only field names from fieldDefinitions and list exactly those in correctedFields."; continue; }
      // A bare constant is a placeholder, not a correction: it would make a real rule never apply (or never fail).
      const tautology = /\|\|\s*true\b|\btrue\s*\|\||&&\s*false\b|\bfalse\s*&&/.test(out.correctedLogic);
      if (tautology || (/^(true|false)$/.test(out.correctedLogic.trim()) && !/^(true|false)$/.test(d.logic.trim()))) {
        note = "\n\nA constant true/false is not a correction. Write the clause's condition with the available fields, or return ok: true if the original logic is the best available expression.";
        continue;
      }
      logCatch({
        station: "2-extract", type: "uncovered_clause", clauseId: d.clauseIds[0],
        summary: `The extractor mis-stated the logic of ${byId.get(d.clauseIds[0])?.citation}; the independent requirement review caught it and corrected it.`,
        evidence: out.problem, before: d.logic, after: out.correctedLogic,
      });
      d.logic = out.correctedLogic;
      d.fields = out.correctedFields;
      return;
    }
    failures.push(`${d.key}: reviewer found a problem but gave no valid correction`);
  });
  return failures;
}

export const extractStation: Station = {
  id: "2-extract",
  name: "Requirement Extractor",
  async run(ctx: Ctx): Promise<StationResult> {
    const clauses: Clause[] = readJson(join(ctx.runDir, "clauses.json"));
    const fields = loadFields();
    const fieldNames = new Set(fields.map((f) => f.name));
    const system = loadPrompt("extract");
    const operative = clauses.filter((c) => c.operative).map((c) => c.id);
    const drafts: Draft[] = [];
    const covered = () => new Set(drafts.flatMap((d) => d.clauseIds));

    for (let round = 0; round <= 2; round++) {
      const missing = operative.filter((id) => !covered().has(id));
      if (!missing.length) break;
      if (round > 0) {
        for (const id of missing) {
          const c = clauses.find((x) => x.id === id)!;
          logCatch({
            station: "2-extract",
            type: "uncovered_clause",
            clauseId: id,
            summary: `The extractor skipped clause ${c.citation}; asked it again.`,
            evidence: c.text,
          });
        }
      }
      const existingKeys = drafts.map((d) => d.key);
      const user = JSON.stringify({
        fields: fields.map(({ name, type, unit, options, help }) => ({ name, type, unit, options, help })),
        clauses,
        targetClauseIds: missing,
        existingKeys,
      });
      const out = await callJSON(makeSchema(clauses, fieldNames, existingKeys), system, user, { station: "2-extract" });
      drafts.push(...out.requirements);
    }

    const stillMissing = operative.filter((id) => !covered().has(id));
    if (stillMissing.length) {
      return { ok: false, counts: { requirements: drafts.length }, message: `clauses with no requirement after 2 retries: ${stillMissing.join(", ")}` };
    }

    const reviewFailures = await reviewDrafts(drafts, clauses, fields, fieldNames);
    if (reviewFailures.length) return { ok: false, counts: { requirements: drafts.length }, message: reviewFailures.join("; ") };

    // Stable order: by position of the first clause. Then assign ids R-01...
    const pos = new Map(clauses.map((c, i) => [c.id, i]));
    drafts.sort((a, b) => Math.min(...a.clauseIds.map((c) => pos.get(c)!)) - Math.min(...b.clauseIds.map((c) => pos.get(c)!)));
    const pad = drafts.length > 99 ? 3 : 2;
    const idOf = new Map(drafts.map((d, i) => [d.key, `R-${String(i + 1).padStart(pad, "0")}`]));
    const reqs: Requirement[] = drafts.map((d) => ({
      id: idOf.get(d.key)!,
      clauseIds: d.clauseIds,
      citation: clauses.find((c) => c.id === d.clauseIds[0])!.citation,
      kind: d.kind,
      summary: d.summary,
      sourceQuote: d.sourceQuote,
      fields: d.fields,
      logic: d.logic,
      overrides: d.overrides.includes("*")
        ? drafts.filter((x) => x.kind !== "exception" && x.key !== d.key).map((x) => idOf.get(x.key)!)
        : d.overrides.map((k) => idOf.get(k)!),
      ambiguity: { flagged: d.ambiguity.flagged, question: d.ambiguity.question, resolution: null, resolvedBy: null },
    }));
    writeJson(join(ctx.runDir, "requirements.json"), reqs);
    return { ok: true, counts: { requirements: reqs.length, flagged: reqs.filter((r) => r.ambiguity.flagged).length, exceptions: reqs.filter((r) => r.kind === "exception").length } };
  },
};
