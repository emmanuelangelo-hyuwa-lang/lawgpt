# Prompt for partner's ChatGPT Pro (law, golden tests, UI)

Best setup: use **Codex** (inside ChatGPT, connected to the GitHub repo), so it reads `AGENTS.md` and the spec on its own. If you're using plain ChatGPT chat instead, paste `docs/SPEC.md`, `contracts/types.ts` and `contracts/fields.json` into the first message.

---

## Step 1 (16:00, ChatGPT with web search): find the law

Prompt:

> Find the official municipal code text for a **home occupation** ordinance from one US city. I need one that is 1 to 3 pages long, has at least 3 numeric limits (employees, customer visits, floor area, hours, vehicles), at least 2 exceptions ("except", "unless", "provided that"), and at least 1 term it doesn't define. Give me 3 candidates with direct links to the official code pages (municode, amlegal, or the city's own site) and a one-line note on each. Do not paraphrase the law.

Then YOU open the link, copy the exact text from the official page, and save it as `laws/v1.txt`, with the source URL on line 1. Don't use AI-retyped text. The real wording is the whole point.

## Step 2 (16:20, both of you, 15 min): agree on fields

Read the law together and write `contracts/fields.json`: one field per fact an applicant would need to give (employees, visits per day, etc.). Keep the names camelCase. This file is the contract between the factory, the golden tests and the form.

## Step 3 (16:35, ChatGPT helps, YOU verify): golden test set

Prompt:

> Here is a city ordinance and a list of input fields. Write 25 to 30 permit applications as JSON matching this schema: `{ id: "G-01", input: { ...every field... }, expected: { decision: "approved" | "corrections_needed", citations: ["§..."] }, note: "why, pointing at the exact words of the law" }`. Include: clearly fine cases, clearly failing cases, cases exactly AT each numeric limit, just over each limit, cases where an exception applies, and cases failing 2+ rules at once. Ordinance: [paste law]. Fields: [paste fields.json].

Then **check every single case yourself against the law**. Fix any wrong ones. This is the independent ground truth that proves the factory works. If it's wrong, the scoreboard means nothing. Save to `golden/cases.json` and commit.

## Step 4 (17:10, Codex): build the UI

Prompt to Codex:

> Read `AGENTS.md`, `docs/SPEC.md` and `contracts/types.ts` first. You own `app/` except `app/src/data/` (that folder is written by the pipeline, read-only for you). Build a Next.js (App Router, TypeScript, Tailwind) app in `app/`. All data comes from JSON files in `app/src/data/latest/` read on the server with `fs` (shapes in `contracts/types.ts`). Until the real run lands, run `npm run sync` at the repo root to copy sample fixtures in.
>
> Pages:
> 1. `/` Dashboard. Header with the law title, city and source link. A **station strip**: 8 cards from `summary.json` showing name, status color and counts. A **"Mistakes the factory caught"** panel from `catches.json`: one row per catch (type badge, station, one-sentence summary), click to expand and show the evidence and a side-by-side before/after code diff. A **scoreboard** from `scoreboard.json`: two big numbers, "Single agent: X / N" vs "Codebook factory: Y / N", with the failures listed under each. Totals row: clauses, requirements, tests passing, clause coverage %, catches.
> 2. `/trace`. Left column: the law, clause by clause from `clauses.json` (citation + text). Right column: the rule code from `code.json`. Hover or click a clause to highlight the requirements, tests and code files linked to it in `trace.json`, and the reverse. Non-operative clauses are greyed out.
> 3. `/review`. "Permit review copilot". A form generated from `contracts/fields.json` (copy it into `app/src/fields.json` at build time, or import it), with 2 buttons that preload sample applications. On submit, a server action imports `review` from `app/src/data/latest/rules/index.ts` and shows the decision as a big badge, then each issue with its citation (clicking a citation shows the clause text from `clauses.json`) and the full letter in a monospace "letter" card with a Copy button.
>
> Style: clean, light, government-serious but modern. One accent color. Big readable numbers, because this will be screen-recorded at 1080p. No auth, no database. Make sure `npm run build` passes.

Follow-up prompts as needed:
- "Add an animated replay on the dashboard: a Run button that reveals stations one by one (about 1.5 s each) and slides catches in as their station completes, using the timestamps in the data. It's for the demo video."
- "Deploy to Vercel with root directory `app`. Make sure `src/data/latest` is included in the build."

## Step 5 (18:30): integrate

`git pull`, then check every page works with the REAL data in `app/src/data/latest/`. Fix anything that breaks on real shapes. Deploy.

## Step 6 (19:00): video

You drive the screen recording and Emmanuel does the voiceover, or the other way round. Follow the script in SPEC.md.
