// Station 3: Ambiguity Gate. Every flagged term needs a human answer (laws/answers.json) or a recorded conservative default.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { Requirement } from "../../contracts/types.js";
import { logCatch } from "../catches.js";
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
      const answer = answerFor(r, question, answers);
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
    console.log("\nFlagged ambiguities (answer them in laws/answers.json as {\"<citation> | <keyword>\": \"answer\"}):");
    for (const r of flagged) console.log(`  ${r.id} ${r.citation} [${r.ambiguity.resolvedBy}] ${r.ambiguity.question}\n      -> ${r.ambiguity.resolution}`);
    const open = reqs.filter((r) => r.ambiguity.flagged && !r.ambiguity.resolution);
    if (open.length) return { ok: false, counts: { flags: flagged.length }, message: `open flags: ${open.map((r) => r.id).join(", ")}` };
    return { ok: true, counts: { flags: flagged.length, human, defaults } };
  },
};
