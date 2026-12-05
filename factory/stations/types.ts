export interface Ctx {
  runDir: string;
  lawPath: string;
  sourceUrl: string;
  lawLines: string[]; // raw lines of the law file, INCLUDING line 1 (the URL)
  law: { title: string; city: string; sourceUrl: string; version: string };
}

export interface StationResult {
  ok: boolean;
  counts: Record<string, number>;
  message?: string; // why the gate failed
}

export interface Station {
  id: string;
  name: string;
  run(ctx: Ctx): Promise<StationResult>;
  /** Called by the orchestrator after the station passed and summary.json was written. */
  post?(ctx: Ctx): void | Promise<void>;
}
