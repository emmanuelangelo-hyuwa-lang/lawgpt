# Codebook: 90-second video, read-along script

**Speakers:** **EMMANUEL** (Emmanuel Angelo-Hyuwa: the factory) and **YANG** (Zhenghan Yang: the product).
**Shot types:** 🎥 FACE (both on camera) · 🖥️ SCREEN (screen recording of the live app) · 🟦 SLIDE (one full-screen slide).
**Pace:** about 230 spoken words (about 250 with the optional line), about 90 seconds at a brisk, natural pace. Time a read-through; if you run over, cut the line marked *(cut if long)*.

The story in one line: **a proof nobody can read is trusted because a checker verified it. City law turned into software has no checker. Codebook is the factory that builds one, and the product staff use is what it builds.**

---

## The script

### 1 · Hook · 0:00–0:09 · 🎥 FACE (both)

**EMMANUEL:** Last month, a proof of the Riemann hypothesis was announced. Fifteen million lines of Lean. No human will ever read it.

**YANG:** And nobody has to. A checker verified every step.

### 2 · Problem · 0:09–0:17 · 🟦 SLIDE A

**EMMANUEL:** Cities have the opposite problem. Laws get turned into permit software by hand, and nobody can check it against the law.

### 3 · What we built · 0:17–0:21 · 🎥 FACE (Yang)

**YANG:** So we built Codebook: a factory that compiles city law into software that staff can check.

### 4 · The product · 0:21–0:35 · 🖥️ SCREEN: Review a permit

**YANG:** This is what staff use. An Alhambra planner reviews a home-business application that stores pool chemicals. Codebook drafts the letter, cites the exact section, and lists fourteen items only staff can check.

### 5 · Product → factory · 0:35–0:47 · 🖥️ SCREEN: Law and code (R-30)

**EMMANUEL:** Click the citation to see where that decision came from: the law's exact words, the rule the factory read from them, the tests, and the code. Every clause is traced like this.

### 6 · The factory · 0:47–1:01 · 🟦 SLIDE B → 🖥️ SCREEN: Factory & catches

**EMMANUEL:** Eight AI agents built it, one per stage. The test writer never sees the code. The coder never sees the tests. No agent checks its own work. *(cut if long:)* Here, a separate reviewer caught a rule that banned garage craft work the law allows.

### 7 · The human in the loop · 1:01–1:12 · 🖥️ SCREEN: R-30 staff answer → 🟦 SLIDE C

**YANG:** Where the law is vague ("customarily found"), the factory doesn't guess. It asks staff. One staff answer took it from nineteen to twenty-seven out of twenty-eight test cases.

### 8 · Honest result · 1:12–1:21 · 🟦 SLIDE D

**EMMANUEL:** On accuracy, it ties a single AI agent. What it adds is the record of why: 197 tests, every clause traced, nothing hidden.

### 9 · Close · 1:21–1:30 · 🎥 FACE (both)

**YANG:** And when staff correct it, a second reviewer approves before anything changes.

**EMMANUEL:** City law in. Software staff can check, out.

**BOTH:** Codebook.

---

## Shot list: what to record

Record the **live site** at 1920×1080, browser zoom 100%, no bookmarks bar: https://codebook-angelos-projects-2c5d102d.vercel.app
(For the feedback part use your local copy, because feedback on Vercel is temporary. The script above doesn't need it.)

Record each clip separately, slowly, with a 2-second pause before and after every click. You'll trim in editing.

| Clip | Goes under | Exact clicks | Hold on |
|---|---|---|---|
| **S1** | Section 4 | Open **Review a permit** → **Sample applications: Pool chemical storage** → **Review application →** | The draft letter "Decision: Corrections needed (1 issue)" with §23.22.170(E)(8), then the **Staff must verify** list (open it if it's collapsed) |
| **S2** | Section 5 | From that draft, click **Trace the cited clause →** (or open `/trace?req=R-30`) | Scroll slowly top to bottom: highlighted law text → requirement logic `!storesHazardousMaterials` → the tests (2/2 passing) → the code |
| **S3** | Section 6 (second half) | **Factory & catches** → **Inspect corrections ↓** → expand **K-001** (the §(E)(2) garage correction) | The red/green before → after lines |
| **S4** | Section 7 (first half) | Back on `/trace?req=R-30` | The teal box "Answered by staff:" |
| **S5** (spare) | Section 8 or B-roll | **Results** page | The comparison table (single agent vs factory, 197/197, 100%) |

## The four slides (plain: dark text, white background, one idea each)

| Slide | Big text | Small text |
|---|---|---|
| **A** (Section 2) | **Law → software, by hand. Nobody can check it.** | Alhambra, CA · Municipal Code §23.22.170 · Home occupation permits |
| **B** (Section 6, first half) | The 8 stations in a row: **Parse → Extract (+ independent reviewer) → Ambiguity gate (staff) → Tests (blind to code) → Code (blind to tests) → Run & repair → Trace → Publish** | No agent checks its own work |
| **C** (Section 7, second half) | **19 → 27 of 28** | One staff answer to one flagged term · 8 cases fixed, 0 broken · p = 0.008 |
| **D** (Section 8) | **Accuracy: a tie with one AI agent (p = 1.00)** · **What it adds: 197 tests · 32/32 clauses traced · 17 vague terms sent to staff** | 28 human-written test applications · fresh cases still needed |

The existing deck (`presentation/Codebook.pptx`) can supply these if you'd rather reuse its slides. Just keep the numbers identical to this table.

## Face-cam recording

- Sit side by side, eye level, window light on your faces, phone or laptop camera 1 m away, landscape.
- Record sections 1, 3 and 9 as **one take** each. Do three takes and keep the best.
- Record your voice-over for the screen and slide sections **on the same mic, in the same room**, then lay it under the clips. Don't try to talk while clicking.
- Look at the lens, not the screen. Smile on "Codebook."

## Editing order

FACE (1) → SLIDE A (2) → FACE Yang (3) → S1 (4) → S2 (5) → SLIDE B then S3 (6) → S4 then SLIDE C (7) → SLIDE D (8) → FACE (9). Hard cuts, no transitions. Captions on: judges often watch muted. End card: the live URL and `github.com/emmanuelangelo-hyuwa-lang/lawgpt`.

## Fact check (every line above is backed)

| Line | Source |
|---|---|
| Riemann hypothesis proof, Lean, announced last month (20 Nov 2026), about 15 million lines, verified by a checker | MIT verification page (Andrew Sutherland): https://math.mit.edu/~drew/grh/. It reports about 15.5M code lines, kernel acceptance by independent checkers, and only three standard axioms. **Don't say** "1,000 lines", "three lemmas" (it's three *axioms*), or that it was done by someone at Anthropic: that page doesn't say so. It does say the checks were run with Claude Code. |
| Pool chemicals → corrections needed, §23.22.170(E)(8) | Verified live on the deployed site |
| 14 items staff must check | `data/latest/rules/index.ts` (`VERIFY`) |
| 32 clauses traced, 197 tests passing | `data/latest/summary.json`, `trace.json` |
| 8 stations, blind tests/code, independent reviewer, K-001 garage correction | `factory/`, `data/latest/catches.json` |
| 19 → 27 of 28, 8 fixed 0 broken, p = 0.008 | `data/latest/comparison.json` ("One human answer (R-30) vs none") |
| Tie with one agent, p = 1.00 | `data/latest/comparison.json` (v3 vs single agent, both models) |
| Second reviewer approves corrections | `factory/memory.ts`, `/feedback` page |
