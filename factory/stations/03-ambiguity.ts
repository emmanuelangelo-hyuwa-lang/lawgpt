// Station 3: Ambiguity Gate. Every flagged term needs a human answer (laws/answers.json) or a recorded conservative default.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { Requirement } from "../../contracts/types.js";
import { logCatch } from "../catches.js";
import { callJSON } from "../llm.js";
import { loadPrompt, mapLimit, readJson, writeJson } from "../util.js";
import type { Ctx, Station, StationResult } from "./types.js";

export const ambiguityStation: Station = {
  id: "3-ambiguity",
  name: "Ambiguity Gate",
  async run(ctx: Ctx): Promise<StationResult> {
    const reqs: Requirement[] = readJson(join(ctx.runDir, "requirements.json"));
    const answers: Record<string, string> = existsSync("laws/answers.json") ? readJson("laws/answers.json") : {};
    const flagged = reqs.filter((r) => r.ambiguity.flagged);
    const system = loadPrompt("ambiguity");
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
      const answer = answers[r.id];
      if (answer) {
        r.ambiguity.resolution = answer;
        r.ambiguity.resolvedBy = "human";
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
    console.log("\nFlagged ambiguities (answer them in laws/answers.json as {\"R-xx\": \"answer\"}):");
    for (const r of flagged) console.log(`  ${r.id} ${r.citation} [${r.ambiguity.resolvedBy}] ${r.ambiguity.question}\n      -> ${r.ambiguity.resolution}`);
    const open = reqs.filter((r) => r.ambiguity.flagged && !r.ambiguity.resolution);
    if (open.length) return { ok: false, counts: { flags: flagged.length }, message: `open flags: ${open.map((r) => r.id).join(", ")}` };
    return { ok: true, counts: { flags: flagged.length, human, defaults } };
  },
};
