// Station 3: Ambiguity Gate. Every flagged term needs a human answer (laws/answers.json) or a recorded conservative default.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { Requirement } from "../../contracts/types.js";
import { logCatch } from "../catches.js";
import { findApprovedAnswer, lawHashOfFile, loadRecords, memoryFile } from "../memory.js";
import { callJSON } from "../llm.js";
import { identifiers, loadFields, loadPrompt, mapLimit, readJson, writeJson } from "../util.js";
import type { Ctx, Station, StationResult } from "./types.js";

/**
 * Find the staff answer for a flagged requirement. Requirement ids are renumbered on every extraction, so an answer keyed
 * by id ("R-30") only fits the run it was written for. Prefer keys of the form "<citation> | <keyword>": the citation must
 * match and the keyword must appear in the question or source quote, so the answer follows the clause, not the number.
 */
function answerFor(r: Requirement, question: string, answers: Record<string, string>): string | undefined {
  const text = `${question} ${r.sourceQuote} ${r.summary}`.toLowerCase();
  for (const [key, answer] of Object.entries(answers)) {
    const [citation, keyword] = key.split("|").map((x) => x.trim());
    if (keyword && citation === r.citation && text.includes(keyword.toLowerCase())) return answer;
  }
  return answers[r.id];
}

export const ambiguityStation: Station = {
  id: "3-ambiguity",
  name: "Ambiguity Gate",
  async run(ctx: Ctx): Promise<StationResult> {
    const reqs: Requirement[] = readJson(join(ctx.runDir, "requirements.json"));
    const answers: Record<string, string> = existsSync("laws/answers.json") ? readJson("laws/answers.json") : {};
    const flagged = reqs.filter((r) => r.ambiguity.flagged);
    const system = loadPrompt("ambiguity");
    const fields = loadFields();
    const fieldNames = new Set(fields.map((f) => f.name));
    // A staff answer must change what the rule checks, not just sit beside it: rewrite the logic to implement it, so the
    // requirement record, the tests and the code all say the same thing.
    const Applied = z.object({ logic: z.string().min(1), fields: z.array(z.string()) }).superRefine((o, c) => {
      for (const id of identifiers(o.logic)) if (!fieldNames.has(id) || !o.fields.includes(id)) c.addIssue({ code: "custom", message: `logic uses "${id}" which is not in fieldDefinitions or not listed in fields` });
      for (const f of o.fields) if (!fieldNames.has(f)) c.addIssue({ code: "custom", message: `"${f}" is not a field` });
    });
    let human = 0;
    let defaults = 0;
    // Reviewer memory (optional): approved staff answers from earlier reviews, used only on an exact match of law hash,
    // citation and source quote. laws/answers.json always wins. Every use, and every reason a record was not used, is
    // written to memory-applied.json for audit.
    const memory = loadRecords();
    const hash = lawHashOfFile(ctx.lawPath);
    const audit = {
      memoryFile: memoryFile(), exists: memory.exists, lawHash: hash, malformedLines: memory.errors.map((e) => e.line),
      applied: [] as { requirementId: string; citation: string; eventIds: string[]; approvalIds: string[] }[],
      notUsed: [] as { requirementId: string; citation: string; reason: string; eventIds: string[] }[],
    };

    await mapLimit(flagged, 4, async (r) => {
      const question = r.ambiguity.question ?? r.summary;
      logCatch({
        station: "3-ambiguity",
        type: "ambiguity_flagged",
        requirementId: r.id,
        clauseId: r.clauseIds[0],
        summary: `The law does not define a term in ${r.citation}; the agent flagged it instead of guessing.`,
        evidence: question,
      });
      let answer = answerFor(r, question, answers);
      if (!answer && memory.exists) {
        const hit = findApprovedAnswer({ lawHash: hash, citation: r.citation, sourceQuote: r.sourceQuote }, memory);
        if (hit.status === "used") {
          answer = hit.answer;
          audit.applied.push({ requirementId: r.id, citation: r.citation, eventIds: hit.eventIds, approvalIds: hit.approvalIds });
        } else if (hit.eventIds.length || memory.errors.length) {
          audit.notUsed.push({ requirementId: r.id, citation: r.citation, reason: hit.reason, eventIds: hit.eventIds });
        }
      }
      if (answer) {
        r.ambiguity.resolution = answer;
        r.ambiguity.resolvedBy = "human";
        const out = await callJSON(
          Applied,
          loadPrompt("apply-answer"),
          JSON.stringify({
            kind: r.kind, summary: r.summary, sourceQuote: r.sourceQuote, logic: r.logic, question, staffAnswer: answer,
            fieldDefinitions: fields.map(({ name, type, unit, options }) => ({ name, type, unit, options })),
          }),
          { station: "3-ambiguity", requirementId: r.id },
        );
        r.logic = out.logic;
        r.fields = out.fields;
        human++;
      } else {
        const out = await callJSON(
          z.object({ resolution: z.string().min(1) }),
          system,
          JSON.stringify({ requirement: r.summary, sourceQuote: r.sourceQuote, logic: r.logic, question }),
          { station: "3-ambiguity", requirementId: r.id },
        );
        r.ambiguity.resolution = out.resolution;
        r.ambiguity.resolvedBy = "default-assumption";
        defaults++;
      }
    });

    writeJson(join(ctx.runDir, "requirements.json"), reqs);
    if (memory.exists) {
      writeJson(join(ctx.runDir, "memory-applied.json"), audit);
      console.log(`\nReviewer memory: ${audit.applied.length} approved answer(s) applied, ${audit.notUsed.length} record(s) not used (see memory-applied.json)`);
      for (const n of audit.notUsed) console.log(`  not used for ${n.requirementId} ${n.citation}: ${n.reason}`);
    }
    console.log("\nFlagged ambiguities (answer them in laws/answers.json as {\"<citation> | <keyword>\": \"answer\"}):");
    for (const r of flagged) console.log(`  ${r.id} ${r.citation} [${r.ambiguity.resolvedBy}] ${r.ambiguity.question}\n      -> ${r.ambiguity.resolution}`);
    const open = reqs.filter((r) => r.ambiguity.flagged && !r.ambiguity.resolution);
    if (open.length) return { ok: false, counts: { flags: flagged.length }, message: `open flags: ${open.map((r) => r.id).join(", ")}` };
    return { ok: true, counts: { flags: flagged.length, human, defaults, ...(memory.exists ? { fromMemory: audit.applied.length } : {}) } };
  },
};
