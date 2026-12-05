// Station 6: Test Runner (no LLM) + Repair loop (LLM).
// The runner is deterministic: it imports each rule with tsx and compares the result with the test's expectation.
// Repair: max 3 rounds per failing requirement. The repair agent sees only the requirement, the code and the FAILING tests.
// If it disputes a test, a blind adjudicator (sees the law and the test, never the code) decides; upheld disputes are quarantined.
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import type { Requirement, RuleResult, TestCase } from "../../contracts/types.js";
import { logCatch } from "../catches.js";
import { callJSON } from "../llm.js";
import { writeCodeJson } from "../template.js";
import { Field, loadFields, loadPrompt, mapLimit, readJson, writeJson } from "../util.js";
import { compileErrors, fileOf, normalize, Out as CodeOut } from "./05-codegen.js";
import type { Ctx, Station, StationResult } from "./types.js";

type Result = { testId: string; pass: boolean; got: boolean; quarantined?: boolean; error?: string };
type RuleFn = (app: Record<string, string | number | boolean>) => RuleResult;

const neutral = (f: Field): string | number | boolean => {
  if (f.type === "boolean") return false;
  if (f.type === "string") return f.options?.includes("general") ? "general" : f.options?.includes("none") ? "none" : (f.options?.[0] ?? "");
  return 0;
};

let version = 0;
async function loadRule(runDir: string, req: Requirement): Promise<RuleFn> {
  const file = resolve(runDir, "rules", `${fileOf(req)}.ts`);
  const mod = await import(`${pathToFileURL(file).href}?v=${++version}`);
  return mod[fileOf(req)];
}

function runTests(req: Requirement, tests: TestCase[], fn: RuleFn | null, defaults: Record<string, string | number | boolean>, quarantined: Set<string>): Result[] {
  return tests.map((t) => {
    try {
      if (!fn) throw new Error("rule failed to load");
      const res = fn({ ...defaults, ...t.input });
      // Exceptions: "pass" means the exception applies. Everything else: complies, or does not apply.
      const got = req.kind === "exception" ? !!res.applies : !res.applies || !!res.pass;
      return { testId: t.id, pass: got === t.expectedPass, got, ...(quarantined.has(t.id) ? { quarantined: true } : {}) };
    } catch (e) {
      return { testId: t.id, pass: false, got: false, error: e instanceof Error ? e.message : String(e), ...(quarantined.has(t.id) ? { quarantined: true } : {}) };
    }
  });
}

const RepairOut = z.object({ code: z.string().optional(), disputeTest: z.boolean().optional(), why: z.string().optional(), disputedTestIds: z.array(z.string()).optional() });
const AdjOut = z.object({ testIsCorrect: z.boolean(), why: z.string() });

export const runAndRepairStation: Station = {
  id: "6-run-and-repair",
  name: "Run + Repair",
  async run(ctx: Ctx): Promise<StationResult> {
    const reqs: Requirement[] = readJson(join(ctx.runDir, "requirements.json"));
    const tests: TestCase[] = readJson(join(ctx.runDir, "tests.json"));
    const defaults = Object.fromEntries(loadFields().map((f) => [f.name, neutral(f)]));
    const testsOf = (id: string) => tests.filter((t) => t.requirementId === id);
    const quarantined = new Set<string>();
    const stats = { repairs: 0, disputed: 0, regressions: 0 };
    const repairSys = loadPrompt("repair");
    const adjSys = loadPrompt("adjudicate");

    const evaluate = async (req: Requirement) => runTests(req, testsOf(req.id), await loadRule(ctx.runDir, req).catch(() => null), defaults, quarantined);

    // Initial run of every test.
    const first = new Map<string, Result[]>();
    for (const req of reqs) first.set(req.id, await evaluate(req));
    const failingReqs = reqs.filter((r) => first.get(r.id)!.some((x) => !x.pass));
    console.log(`  initial run: ${[...first.values()].flat().filter((x) => x.pass).length}/${tests.length} pass, ${failingReqs.length} requirements failing`);

    await mapLimit(failingReqs, 4, async (req) => {
      const file = join(ctx.runDir, "rules", `${fileOf(req)}.ts`);
      const view = { id: req.id, citation: req.citation, kind: req.kind, sourceQuote: req.sourceQuote, logic: req.logic, ambiguityResolution: req.ambiguity.resolution };
      let results = first.get(req.id)!;
      let extra = "";
      for (let round = 1; round <= 3; round++) {
        const failing = results.filter((r) => !r.pass && !quarantined.has(r.testId));
        if (!failing.length) return;
        const before = readFileSync(file, "utf8");
        const failView = failing.map((r) => {
          const t = tests.find((x) => x.id === r.testId)!;
          return { id: t.id, input: t.input, expectedPass: t.expectedPass, got: r.got, error: r.error, rationale: t.rationale };
        });
        const out = await callJSON(RepairOut, repairSys, JSON.stringify({ requirement: view, code: before, failingTests: failView }) + extra, { station: "6-run-and-repair", requirementId: req.id });

        if (out.disputeTest) {
          const ids = out.disputedTestIds?.length ? out.disputedTestIds : failing.map((f) => f.testId);
          for (const id of ids.filter((i) => failing.some((f) => f.testId === i))) {
            const t = tests.find((x) => x.id === id)!;
            const adj = await callJSON(AdjOut, adjSys, JSON.stringify({ requirement: view, test: { id: t.id, input: t.input, expectedPass: t.expectedPass, rationale: t.rationale } }), { station: "6-run-and-repair", requirementId: req.id });
            if (!adj.testIsCorrect) {
              quarantined.add(id);
              stats.disputed++;
              logCatch({ station: "6-run-and-repair", type: "test_disputed", requirementId: req.id, clauseId: req.clauseIds[0],
                summary: `The test ${id} for ${req.citation} expected the wrong answer; the code agent disputed it and an independent check agreed.`,
                evidence: `Test: ${JSON.stringify({ input: t.input, expectedPass: t.expectedPass, rationale: t.rationale })}\nCode agent: ${out.why ?? ""}\nAdjudicator: ${adj.why}` });
            } else {
              extra += `\n\nNote: the independent adjudicator confirmed test ${id} is correct (${adj.why}). Fix the code.`;
            }
          }
          results = await evaluate(req).then((r) => r);
          continue;
        }
        if (!out.code) { extra += "\n\nYou returned neither code nor a dispute. Return {\"code\": ...}."; continue; }

        // Apply the repair, check it compiles, then re-run this requirement's tests (other rules are untouched).
        let after = normalize(out.code, req);
        const parsed = CodeOut(req).safeParse({ code: after });
        const prevPass = new Set(results.filter((r) => r.pass).map((r) => r.testId));
        writeFileSync(file, after);
        const errs = parsed.success ? compileErrors(join(ctx.runDir, "rules"), ["types.ts", `${fileOf(req)}.ts`]).get(`${fileOf(req)}.ts`) : [parsed.error.message];
        if (errs) {
          writeFileSync(file, before);
          logCatch({ station: "6-run-and-repair", type: "compile_error_repaired", requirementId: req.id, clauseId: req.clauseIds[0],
            summary: `A repair attempt for ${req.id} did not compile; rejected and asked again.`, evidence: errs.join("\n"), before, after });
          extra += `\n\nYour previous repair did not compile:\n${errs.join("\n")}`;
          continue;
        }
        const next = await evaluate(req);
        const regressed = next.filter((r) => !r.pass && prevPass.has(r.testId));
        if (regressed.length) {
          writeFileSync(file, before);
          stats.regressions++;
          logCatch({ station: "6-run-and-repair", type: "regression_blocked", requirementId: req.id, clauseId: req.clauseIds[0],
            summary: `A fix for ${req.id} broke a test that was passing; the fix was reverted.`,
            evidence: `Newly failing: ${regressed.map((r) => r.testId).join(", ")}`, before, after });
          extra += `\n\nYour previous repair broke previously passing tests ${regressed.map((r) => r.testId).join(", ")}; reverted. Fix the failing tests without breaking these.`;
          continue;
        }
        const nowFailing = next.filter((r) => !r.pass && !quarantined.has(r.testId));
        if (nowFailing.length < failing.length) {
          stats.repairs++;
          logCatch({ station: "6-run-and-repair", type: "test_failure_repaired", requirementId: req.id, clauseId: req.clauseIds[0],
            summary: `The code agent got ${req.citation} wrong (${failing.length} failing test${failing.length > 1 ? "s" : ""}); the independent tests caught it and the repair fixed it.`,
            evidence: JSON.stringify(failView, null, 2), before, after });
          results = next;
          extra = "";
        } else {
          writeFileSync(file, before); // no improvement: keep the original
          extra += `\n\nYour previous repair did not fix the failing tests (still failing: ${nowFailing.map((r) => r.testId).join(", ")}).`;
        }
      }
    });

    // Final full run of ALL tests.
    const finalResults: Result[] = [];
    for (const req of reqs) finalResults.push(...(await evaluate(req)));
    writeJson(join(ctx.runDir, "test-results.json"), finalResults);
    writeCodeJson(ctx.runDir);

    const active = finalResults.filter((r) => !r.quarantined);
    const failing = active.filter((r) => !r.pass);
    const counts = { passing: active.filter((r) => r.pass).length, total: tests.length, quarantined: finalResults.length - active.length, repairs: stats.repairs, regressions: stats.regressions, escalated: failing.length };
    if (failing.length) {
      const byReq = new Map<string, string[]>();
      for (const f of failing) { const rid = tests.find((t) => t.id === f.testId)!.requirementId; byReq.set(rid, [...(byReq.get(rid) ?? []), f.testId]); }
      return { ok: false, counts, message: `escalated after 3 repair rounds: ${[...byReq].map(([r, t]) => `${r} (${t.join(",")})`).join("; ")}` };
    }
    return { ok: true, counts };
  },
};
