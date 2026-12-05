// Copies the latest real run (or the sample fixtures if none yet) into the UI's data folder.
import { cpSync, existsSync, rmSync, mkdirSync } from "node:fs";
const src = existsSync("data/latest/summary.json") ? "data/latest" : "fixtures/latest";
const dst = "app/src/data/latest";
rmSync(dst, { recursive: true, force: true });
mkdirSync(dst, { recursive: true });
cpSync(src, dst, { recursive: true });
console.log(`synced ${src} -> ${dst}`);
