// Station 5: Code Generator (LLM). Sees ONE requirement at a time. NEVER tests.
// The FACTORY writes rules/index.ts and rules/types.ts from templates.
// Gate: every file compiles (one LLM fix round per broken file, logged as compile_error_repaired) and has // @implements R-NN.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { z } from "zod";
import type { Requirement } from "../../contracts/types.js";
import { logCatch } from "../catches.js";
import { callJSON } from "../llm.js";
import { generateIndex, TYPES_TS } from "../template.js";
import { loadFields, loadPrompt, mapLimit, readJson, writeJson } from "../util.js";
import type { Ctx, Station, StationResult } from "./types.js";

const TYPE_IMPORT = `import type { Application, RuleResult } from "./types";`;
export const fileOf = (r: Requirement) => `r${r.id.slice(2)}`;

export function normalize(code: string, req: Requirement): string {
  const body = code.split("\n").filter((l) => !/^\s*import\s/.test(l)).join("\n").trim();
  return `${TYPE_IMPORT}\n${body}\n`;
}

export const Out = (req: Requirement) =>
  z.object({ code: z.string() }).superRefine((o, ctx) => {
    const bad = (m: string) => ctx.addIssue({ code: "custom", message: m });
    if (!o.code.includes(`// @implements ${req.id}`)) bad(`missing "// @implements ${req.id}" comment`);
    if (!new RegExp(`export function ${fileOf(req)}\\s*\\(`).test(o.code)) bad(`missing "export function ${fileOf(req)}("`);
    if (/\b(require|fetch|process|eval)\b/.test(o.code)) bad("forbidden global");
  });

export function compileErrors(dir: string, files: string[]): Map<string, string[]> {
  const program = ts.createProgram(files.map((f) => join(dir, f)), {
    strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, types: [],
  });
  const errs = new Map<string, string[]>();
  for (const d of ts.getPreEmitDiagnostics(program)) {
    const f = d.file?.fileName.split("/").pop();
    if (!f) continue;
    const pos = d.file && d.start != null ? d.file.getLineAndCharacterOfPosition(d.start) : null;
    const msg = `line ${pos ? pos.line + 1 : "?"}: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`;
    errs.set(f, [...(errs.get(f) ?? []), msg]);
  }
  return errs;
}

export const codegenStation: Station = {
  id: "5-codegen",
  name: "Code Generator",
  async run(ctx: Ctx): Promise<StationResult> {
    const reqs: Requirement[] = readJson(join(ctx.runDir, "requirements.json"));
    const fields = loadFields();
    const system = loadPrompt("codegen");
    const dir = join(ctx.runDir, "rules");
    mkdirSync(dir, { recursive: true });

    const codes = new Map<string, string>();
    await mapLimit(reqs, 5, async (req) => {
      const view = {
        id: req.id, functionName: fileOf(req), citation: req.citation, kind: req.kind, summary: req.summary,
        sourceQuote: req.sourceQuote, logic: req.logic, fields: req.fields, ambiguityResolution: req.ambiguity.resolution,
        fieldDefinitions: fields.filter((f) => req.fields.includes(f.name)).map(({ name, type, unit, options }) => ({ name, type, unit, options })),
      };
      const out = await callJSON(Out(req), system, JSON.stringify(view), { station: "5-codegen", requirementId: req.id });
      codes.set(req.id, normalize(out.code, req));
    });

    writeFileSync(join(dir, "types.ts"), TYPES_TS);
    for (const req of reqs) writeFileSync(join(dir, `${fileOf(req)}.ts`), codes.get(req.id)!);

    // Compile gate: up to 2 LLM fix rounds per broken file. A catch is logged only once the file really compiles.
    const ruleFiles = reqs.map((r) => `${fileOf(r)}.ts`);
    const fixSystem = loadPrompt("codegen-fix");
    const firstErrors = new Map<string, { before: string; errors: string[] }>();
    let errs = compileErrors(dir, ["types.ts", ...ruleFiles]);
    for (let round = 1; round <= 2 && errs.size; round++) {
      for (const req of reqs) {
        const e = errs.get(`${fileOf(req)}.ts`);
        if (!e) continue;
        const current = codes.get(req.id)!;
        if (!firstErrors.has(req.id)) firstErrors.set(req.id, { before: current, errors: e });
        const out = await callJSON(Out(req), fixSystem, JSON.stringify({ requirement: { id: req.id, logic: req.logic, citation: req.citation }, code: current, errors: e, round }), { station: "5-codegen", requirementId: req.id });
        const after = normalize(out.code, req);
        codes.set(req.id, after);
        writeFileSync(join(dir, `${fileOf(req)}.ts`), after);
      }
      errs = compileErrors(dir, ["types.ts", ...ruleFiles]);
    }
    for (const req of reqs) {
      const first = firstErrors.get(req.id);
      if (!first || errs.has(`${fileOf(req)}.ts`)) continue;
      logCatch({
        station: "5-codegen", type: "compile_error_repaired", requirementId: req.id, clauseId: req.clauseIds[0],
        summary: `The code generator wrote ${req.id} with a compile error; the compile gate caught it and the fix compiled.`, evidence: first.errors.join("\n"), before: first.before, after: codes.get(req.id)!,
      });
    }
    const still = errs;

    writeFileSync(join(dir, "index.ts"), generateIndex({ reqs, lawTitle: ctx.law.title, lawVersion: ctx.law.version }));
    const codeJson = ["types.ts", ...ruleFiles, "index.ts"].map((f) => ({ file: `rules/${f}`, content: readFileSync(join(dir, f), "utf8") }));
    writeJson(join(ctx.runDir, "code.json"), codeJson);

    const counts = { files: reqs.length };
    if (still.size) return { ok: false, counts, message: [...still].map(([f, e]) => `${f}: ${e[0]}`).join("; ") };
    return { ok: true, counts };
  },
};
