// One helper for every LLM call: JSON in, Zod-validated JSON out, disk-cached.
import "dotenv/config";
import OpenAI from "openai";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ZodType } from "zod";
import { logCatch, type CatchInput } from "./catches.js";

const CACHE_DIR = ".cache";

export type CallOpts = {
  station?: string;
  requirementId?: string | null;
  clauseId?: string | null;
  retries?: number; // extra attempts after the first (default 2)
};

let client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!client) {
    if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY missing in .env");
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL || undefined,
    });
  }
  return client;
}

export function modelName(): string {
  const m = process.env.MODEL;
  if (!m) throw new Error("MODEL missing in .env");
  return m;
}

function cachePath(model: string, system: string, user: string): string {
  const key = createHash("sha256").update([model, system, user].join("\u0000")).digest("hex");
  return join(CACHE_DIR, `${key}.json`);
}

/**
 * Ask the model for a JSON OBJECT (the root must be an object, wrap arrays as {items: [...]}).
 * Invalid JSON or a Zod failure triggers up to `retries` retries, each logged as a `schema_retry` catch.
 * Only validated responses are cached, so reruns are free and instant.
 */
export async function callJSON<T>(schema: ZodType<T>, system: string, user: string, opts: CallOpts = {}): Promise<T> {
  const model = modelName();
  const file = cachePath(model, system, user);
  if (existsSync(file)) {
    const raw = JSON.parse(readFileSync(file, "utf8"));
    if (raw && raw.__v === 2) {
      // Replay the retries that really happened when this response was first produced, so reruns keep the honest catch log.
      for (const c of raw.retries as CatchInput[]) logCatch(c);
      return schema.parse(raw.value);
    }
    return schema.parse(raw);
  }
  const retriesLog: CatchInput[] = [];

  const retries = opts.retries ?? 2;
  const sys = `${system}\n\nRespond with a single JSON object and nothing else.`;
  let prompt = user;
  let lastErr = "";

  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await getClient().chat.completions.create({
      model,
      messages: [
        { role: "system", content: sys },
        { role: "user", content: prompt },
      ],
      response_format: { type: "json_object" },
    });
    const text = res.choices[0]?.message?.content ?? "";
    try {
      const value = schema.parse(JSON.parse(text));
      mkdirSync(CACHE_DIR, { recursive: true });
      writeFileSync(file, JSON.stringify({ __v: 2, value, retries: retriesLog }));
      return value;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
      if (attempt < retries) {
        const entry: CatchInput = {
          station: opts.station ?? "llm",
          type: "schema_retry",
          requirementId: opts.requirementId ?? null,
          clauseId: opts.clauseId ?? null,
          summary: `Model returned invalid JSON output (attempt ${attempt + 1}), asked again.`,
          evidence: `${lastErr.slice(0, 600)}\n--- raw output ---\n${text.slice(0, 600)}`,
        };
        retriesLog.push(entry);
        logCatch(entry);
        prompt = `${user}\n\nYour previous reply was invalid: ${lastErr.slice(0, 600)}\nReturn corrected JSON only.`;
      }
    }
  }
  throw new Error(`LLM output still invalid after ${retries + 1} attempts: ${lastErr}`);
}
