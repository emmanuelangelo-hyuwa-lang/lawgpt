// Station 1: Clause Parser (no LLM). Law text -> clause tree.
// Gate: every non-empty line (except line 1, the source URL) belongs to exactly one clause.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { Clause } from "../../contracts/types.js";
import type { Ctx, Station, StationResult } from "./types.js";

// Levels: 0 section, 1 (A), 2 (1), 3 (a)/(i)
type Marker = { level: number; label: string; rest: string; isSection: boolean };

const SEC_PREFIXED = /^(?:Sec(?:tion)?\.?\s+|§\s*)(\d+(?:\.\d+)*[A-Za-z]?)\.?\s*[-–—:.]?\s*(.*)$/i;
const SEC_DOTTED = /^(\d+(?:\.\d+)+[A-Za-z]?)\.?\s+(.*)$/;
const BARE_NUM = /^(\d+)\.\s+(.*)$/; // "1. Text": section if no section seen yet, else level 2
const UPPER = /^\(([A-Z])\)\s*(.*)$|^([A-Z])\.\s+(.*)$/;
const NUM = /^\((\d+)\)\s*(.*)$/;
const LOWER = /^\(([a-z]{1,4})\)\s*(.*)$/;

function detect(line: string, haveSection: boolean): Marker | null {
  let m: RegExpMatchArray | null;
  if ((m = line.match(SEC_PREFIXED))) return { level: 0, label: m[1], rest: m[2], isSection: true };
  if ((m = line.match(SEC_DOTTED))) return { level: 0, label: m[1], rest: m[2], isSection: true };
  if ((m = line.match(UPPER))) return { level: 1, label: m[1] ?? m[3], rest: m[2] ?? m[4] ?? "", isSection: false };
  if ((m = line.match(NUM))) return { level: 2, label: m[1], rest: m[2], isSection: false };
  if ((m = line.match(LOWER))) return { level: 3, label: m[1], rest: m[2], isSection: false };
  if ((m = line.match(BARE_NUM))) {
    return haveSection
      ? { level: 2, label: m[1], rest: m[2], isSection: false }
      : { level: 0, label: m[1], rest: m[2], isSection: true };
  }
  return null;
}

const MODAL = /\b(shall|must|may|not|no|only|except|unless|prohibited|permitted|required|allowed|limited|provided|exceed|more than|less than|at least|at most)\b/i;
const HISTORY = /^\((?:Ord|Res|Amended|Added|Prior code)\b/i;
const PURPOSE = /^(the )?(purpose|intent)\b|\bpurpose of this\b|\bit is the intent\b|\bfindings?\b/i;

interface Draft {
  id: string;
  citation: string;
  text: string;
  parent: string | null;
  lines: number[];
  children: number;
  isPreamble: boolean;
}

export function parseLaw(lawLines: string[]): { clauses: Clause[]; lineAssign: Map<number, string[]> } {
  const drafts: Draft[] = [];
  const byId = new Set<string>();
  const lineAssign = new Map<number, string[]>();
  const stack: { level: number; label: string; draft: Draft }[] = [];
  let section = "0";
  let haveSection = false;
  let last: Draft | null = null;

  const uniqueId = (base: string) => {
    let id = base, n = 2;
    while (byId.has(id)) id = `${base}-${n++}`; // TODO(decide): duplicate labels get a -N suffix
    byId.add(id);
    return id;
  };
  const assign = (lineNo: number, d: Draft) => {
    d.lines.push(lineNo);
    lineAssign.set(lineNo, [...(lineAssign.get(lineNo) ?? []), d.id]);
  };

  // Preamble holds any text before the first numbered section (e.g. the law's title line).
  const preamble: Draft = { id: uniqueId("C-0"), citation: "§0", text: "", parent: null, lines: [], children: 0, isPreamble: true };
  drafts.push(preamble);
  last = preamble;

  for (let i = 1; i < lawLines.length; i++) { // i = 0 is the URL line
    const raw = lawLines[i].trim();
    if (!raw) continue;
    const lineNo = i + 1;
    if (HISTORY.test(raw)) {
      const h: Draft = { id: uniqueId("C-history"), citation: "§history", text: raw, parent: null, lines: [], children: 0, isPreamble: true };
      drafts.push(h);
      assign(lineNo, h);
      last = h;
      continue;
    }
    const mk = detect(raw, haveSection);
    if (!mk) {
      // continuation of the previous clause
      last!.text = (last!.text + " " + raw).trim();
      assign(lineNo, last!);
      continue;
    }
    if (mk.isSection) {
      haveSection = true;
      section = mk.label;
    }
    while (stack.length && stack[stack.length - 1].level >= mk.level) stack.pop();
    const parentEntry = stack[stack.length - 1];
    const labelsAfterSection = [...stack.filter((s) => s.level > 0).map((s) => s.label), ...(mk.isSection ? [] : [mk.label])];
    const idBase = mk.isSection ? `C-${mk.label}` : `C-${section}.${labelsAfterSection.join(".")}`;
    const citation = mk.isSection
      ? `§${mk.label}`
      : `§${section}` +
        [...stack.filter((s) => s.level > 0), { level: mk.level, label: mk.label }].map((s) => `(${s.label})`).join("");
    const d: Draft = {
      id: uniqueId(idBase),
      citation,
      text: mk.rest.trim(),
      parent: parentEntry ? parentEntry.draft.id : null,
      lines: [],
      children: 0,
      isPreamble: false,
    };
    if (parentEntry) parentEntry.draft.children++;
    drafts.push(d);
    assign(lineNo, d);
    stack.push({ level: mk.level, label: mk.label, draft: d });
    last = d;
  }

  const clauses: Clause[] = drafts
    .filter((d) => !(d.isPreamble && d.lines.length === 0))
    .map((d) => {
      const words = d.text.split(/\s+/).filter(Boolean).length;
      const isTopSection = d.parent === null && !d.isPreamble;
      // A short label-only clause (a title, or "Client visits." above its sub-items) carries no rule itself.
      const heading = (isTopSection || d.children > 0) && (words <= 5 || (words <= 12 && !MODAL.test(d.text)));
      const purpose = PURPOSE.test(d.text);
      const intro = d.children > 0 && (/:\s*$/.test(d.text) || /\b(the )?following\b[^.]*\.?\s*$/i.test(d.text));
      const empty = d.text === "";
      const operative = !(d.isPreamble || heading || purpose || intro || empty);
      return Clause.parse({ id: d.id, citation: d.citation, text: d.text, parent: d.parent, operative });
    });
  return { clauses, lineAssign };
}

export function checkGate(lawLines: string[], lineAssign: Map<number, string[]>): string[] {
  const problems: string[] = [];
  for (let i = 1; i < lawLines.length; i++) {
    if (!lawLines[i].trim()) continue;
    const owners = lineAssign.get(i + 1) ?? [];
    if (owners.length !== 1) problems.push(`line ${i + 1} belongs to ${owners.length} clauses: "${lawLines[i].trim().slice(0, 60)}"`);
  }
  return problems;
}

export const parseStation: Station = {
  id: "1-parse",
  name: "Clause Parser",
  async run(ctx: Ctx): Promise<StationResult> {
    const { clauses, lineAssign } = parseLaw(ctx.lawLines);
    writeFileSync(join(ctx.runDir, "clauses.json"), JSON.stringify(clauses, null, 2) + "\n");
    const problems = checkGate(ctx.lawLines, lineAssign);
    const counts = { clauses: clauses.length, operative: clauses.filter((c) => c.operative).length };
    if (clauses.filter((c) => c.id !== "C-0").length === 0) problems.push("no numbered clauses found, check the law formatting");
    if (problems.length) return { ok: false, counts, message: problems.join("; ") };
    return { ok: true, counts };
  },
};
