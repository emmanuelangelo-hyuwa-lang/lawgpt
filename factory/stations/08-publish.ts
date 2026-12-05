// Station 8: Publish. Runs only when 6 and 7 are green (the orchestrator stops on a failed gate).
// Rewrites rules/index.ts with the "verified by N tests" footer, then copies the run to data/latest and app/src/data/latest.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Requirement } from "../../contracts/types.js";
import { generateIndex, writeCodeJson } from "../template.js";
import { readJson } from "../util.js";
import type { Ctx, Station, StationResult } from "./types.js";

export const publishStation: Station = {
  id: "8-publish",
  name: "Publish",
  async run(ctx: Ctx): Promise<StationResult> {
    const reqs: Requirement[] = readJson(join(ctx.runDir, "requirements.json"));
    const results: { pass: boolean; quarantined?: boolean }[] = readJson(join(ctx.runDir, "test-results.json"));
    const verified = results.filter((r) => r.pass && !r.quarantined).length;
    writeFileSync(join(ctx.runDir, "rules", "index.ts"), generateIndex({ reqs, lawTitle: ctx.law.title, lawVersion: ctx.law.version, testsVerified: verified }));
    writeCodeJson(ctx.runDir);
    return { ok: true, counts: { files: readdirSync(ctx.runDir).length } };
  },
  // After summary.json is final, copy the finished run where the UI and the scripts read it.
  post(ctx: Ctx) {
    for (const dst of ["data/latest", "app/src/data/latest"]) {
      rmSync(dst, { recursive: true, force: true });
      mkdirSync(dst, { recursive: true });
      cpSync(ctx.runDir, dst, { recursive: true });
      console.log(`published -> ${dst}`);
    }
  },
};
