// Station 7: Trace Auditor (no LLM). Law clause -> requirement -> tests -> code, deterministic.
// Gate: every requirement has code and tests, every operative clause is covered, and there is no orphan code.
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import type { Clause, Requirement, TestCase, TraceRow } from "../../contracts/types.js";
import { logCatch } from "../catches.js";
import { writeCodeJson } from "../template.js";
import { readJson, writeJson } from "../util.js";
import { fileOf } from "./05-codegen.js";
import type { Ctx, Station, StationResult } from "./types.js";

type Fn = { name: string; tag: string | null; lines: [number, number]; start: number; end: number; text: string };

function exportedFunctions(text: string): Fn[] {
  const sf = ts.createSourceFile("x.ts", text, ts.ScriptTarget.ES2022, true);
  const out: Fn[] = [];
  for (const st of sf.statements) {
    if (!ts.isFunctionDeclaration(st) || !st.name) continue;
    if (!st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    const full = st.getFullStart();
    const comments = ts.getLeadingCommentRanges(text, full) ?? [];
    const lead = comments.map((c) => text.slice(c.pos, c.end)).join("\n");
    const tag = lead.match(/@implements\s+(R-\d+)/)?.[1] ?? null;
    const first = comments.length ? comments[0].pos : st.getStart(sf);
    const l1 = sf.getLineAndCharacterOfPosition(first).line + 1;
    const l2 = sf.getLineAndCharacterOfPosition(st.getEnd()).line + 1;
    out.push({ name: st.name.text, tag, lines: [l1, l2], start: first, end: st.getEnd(), text: text.slice(first, st.getEnd()) });
  }
  return out;
}

export const traceStation: Station = {
  id: "7-trace",
  name: "Trace Auditor",
  async run(ctx: Ctx): Promise<StationResult> {
    const clauses: Clause[] = readJson(join(ctx.runDir, "clauses.json"));
    const reqs: Requirement[] = readJson(join(ctx.runDir, "requirements.json"));
    const tests: TestCase[] = readJson(join(ctx.runDir, "tests.json"));
    const dir = join(ctx.runDir, "rules");
    const reqIds = new Set(reqs.map((r) => r.id));
    const problems: string[] = [];
    let orphans = 0;
    const codeOf = new Map<string, { file: string; fn: string; lines: [number, number] }>();

    // Rule files that belong to no requirement are orphans: delete them.
    for (const f of readdirSync(dir)) {
      if (!/^r\d+\.ts$/.test(f)) continue;
      if (!reqs.some((r) => `${fileOf(r)}.ts` === f)) {
        logCatch({ station: "7-trace", type: "orphan_code_removed", summary: `The code generator produced ${f}, which implements no requirement; deleted.`, before: readFileSync(join(dir, f), "utf8") });
        rmSync(join(dir, f));
        orphans++;
      }
    }
    // Within each rule file: every exported function needs an @implements tag of an existing requirement; extras are removed.
    for (const req of reqs) {
      const path = join(dir, `${fileOf(req)}.ts`);
      if (!existsSync(path)) { problems.push(`${req.id}: no code file`); continue; }
      let text = readFileSync(path, "utf8");
      const fns = exportedFunctions(text);
      const orphanFns = fns.filter((f) => f.tag !== req.id || f.name !== fileOf(req));
      for (const o of [...orphanFns].sort((a, b) => b.start - a.start)) {
        logCatch({ station: "7-trace", type: "orphan_code_removed", requirementId: req.id, clauseId: req.clauseIds[0],
          summary: `Function ${o.name} in ${fileOf(req)}.ts has no matching requirement tag${o.tag ? ` (${o.tag})` : ""}: code that traces to no clause was removed.`, before: o.text });
        text = text.slice(0, o.start) + text.slice(o.end);
        orphans++;
      }
      if (orphanFns.length) writeFileSync(path, text);
      const main = exportedFunctions(text).find((f) => f.tag === req.id && f.name === fileOf(req));
      if (!main) problems.push(`${req.id}: no tagged function`);
      else codeOf.set(req.id, { file: `rules/${fileOf(req)}.ts`, fn: main.name, lines: main.lines });
    }

    const rows: TraceRow[] = clauses.map((c) => {
      const rs = reqs.filter((r) => r.clauseIds.includes(c.id));
      const ts_ = tests.filter((t) => rs.some((r) => r.id === t.requirementId));
      const code = rs.map((r) => codeOf.get(r.id)).filter((x): x is NonNullable<typeof x> => !!x);
      const status: TraceRow["status"] = !c.operative ? "non-operative" : rs.length === 0 || code.length < rs.length ? "unimplemented" : ts_.length === 0 ? "untested" : "covered";
      return { clauseId: c.id, requirementIds: rs.map((r) => r.id), testIds: ts_.map((t) => t.id), code, status };
    });
    writeJson(join(ctx.runDir, "trace.json"), rows);
    writeCodeJson(ctx.runDir);

    const operative = rows.filter((r) => r.status !== "non-operative");
    const covered = operative.filter((r) => r.status === "covered");
    for (const r of operative.filter((x) => x.status !== "covered")) problems.push(`clause ${r.clauseId} is ${r.status}`);
    for (const r of reqs) if (!tests.some((t) => t.requirementId === r.id)) problems.push(`${r.id}: no tests`);
    const counts = { coverage: Math.round((1000 * covered.length) / Math.max(1, operative.length)) / 10, covered: covered.length, operative: operative.length, orphans };
    return problems.length ? { ok: false, counts, message: problems.join("; ") } : { ok: true, counts };
  },
};
