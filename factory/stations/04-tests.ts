// Station 4: Test Writer (LLM). Sees ONLY requirements + field definitions. Never any code.
// Gate: at least 1 test per requirement, and boundary tests (inside/at/outside) for every numeric limit.
import { join } from "node:path";
import { z } from "zod";
import type { Requirement, TestCase } from "../../contracts/types.js";
import { callJSON } from "../llm.js";
import { Field, loadFields, loadPrompt, mapLimit, readJson, thresholds, writeJson } from "../util.js";
import type { Ctx, Station, StationResult } from "./types.js";

const Out = z.object({
  tests: z.array(
    z.object({
      kind: z.enum(["positive", "negative", "boundary", "exception"]),
      input: z.record(z.union([z.string(), z.number(), z.boolean()])),
      expectedPass: z.boolean(),
      rationale: z.string().min(1),
    }),
  ),
});

function makeSchema(req: Requirement, fields: Field[]) {
  const spec = new Map(fields.map((f) => [f.name, f]));
  return Out.superRefine((o, ctx) => {
    const bad = (m: string) => ctx.addIssue({ code: "custom", message: m });
    if (o.tests.length === 0) bad("no tests");
    for (const t of o.tests) {
      for (const [k, v] of Object.entries(t.input)) {
        const f = spec.get(k);
        if (!f || !req.fields.includes(k)) { bad(`input uses "${k}" which is not one of this requirement's fields`); continue; }
        if (f.type === "boolean" && typeof v !== "boolean") bad(`${k} must be boolean`);
        if (f.type === "integer" && !(typeof v === "number" && Number.isInteger(v))) bad(`${k} must be an integer`);
        if (f.type === "number" && typeof v !== "number") bad(`${k} must be a number`);
        if (f.type === "string" && (typeof v !== "string" || (f.options && !f.options.includes(v)))) bad(`${k} must be one of ${f.options?.join(", ") ?? "a string"}`);
      }
    }
  });
}

const needBoundary = (req: Requirement) => thresholds(req.logic).length * 2;

export const testsStation: Station = {
  id: "4-tests",
  name: "Test Writer",
  async run(ctx: Ctx): Promise<StationResult> {
    const reqs: Requirement[] = readJson(join(ctx.runDir, "requirements.json"));
    const fields = loadFields();
    const system = loadPrompt("tests");
    const problems: string[] = [];

    const perReq = await mapLimit(reqs, 5, async (req) => {
      const view = {
        id: req.id, citation: req.citation, kind: req.kind, summary: req.summary, sourceQuote: req.sourceQuote,
        logic: req.logic, fields: req.fields, ambiguityResolution: req.ambiguity.resolution,
        fieldDefinitions: fields.filter((f) => req.fields.includes(f.name)).map(({ name, type, unit, options }) => ({ name, type, unit, options })),
      };
      let note = "";
      let tests: z.infer<typeof Out>["tests"] = [];
      for (let attempt = 0; attempt <= 2; attempt++) {
        const out = await callJSON(makeSchema(req, fields), system, JSON.stringify(view) + note, { station: "4-tests", requirementId: req.id });
        tests = out.tests;
        const boundary = tests.filter((t) => t.kind === "boundary").length;
        if (boundary >= needBoundary(req)) break;
        note = `\n\nYour previous tests had only ${boundary} boundary tests. This requirement has ${thresholds(req.logic).length} numeric limit(s): write at least ${needBoundary(req)} boundary tests (just inside, exactly at, just outside each limit).`;
        if (attempt === 2) problems.push(`${req.id}: only ${boundary} boundary tests, need ${needBoundary(req)}`);
      }
      return { req, tests };
    });

    const all: TestCase[] = [];
    for (const { req, tests } of perReq) {
      if (tests.length === 0) problems.push(`${req.id}: no tests`);
      tests.forEach((t, i) =>
        all.push({ id: `T-${req.id.slice(2)}-${String(i + 1).padStart(2, "0")}`, requirementId: req.id, kind: t.kind, input: t.input, expectedPass: t.expectedPass, rationale: t.rationale }),
      );
    }
    writeJson(join(ctx.runDir, "tests.json"), all);
    const counts = { tests: all.length, boundary: all.filter((t) => t.kind === "boundary").length };
    return problems.length ? { ok: false, counts, message: problems.join("; ") } : { ok: true, counts };
  },
};
