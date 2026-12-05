# Context for coding agents (Claude Code reads this file; AGENTS.md has the same content for Codex/ChatGPT)

We are 2 people building **Codebook** at a hackathon with a hard deadline (feature freeze 19:00 JST, submit by 20:30 JST, Dec 5 2026).

READ `docs/SPEC.md` FIRST. It is the single source of truth. `contracts/types.ts` and `contracts/fields.json` are the data contract.

Rules for every agent working in this repo:
- Stay inside your owner's folders (see "Repo ownership" in SPEC.md). Never edit the other person's folders.
- Never change `contracts/` without the human saying so.
- Prefer boring, working code over clever code. No new frameworks. TypeScript everywhere.
- Never invent law text, numbers or results. Never fake a catch or a score.
- Never commit secrets. Keys live in `.env` (gitignored).
- Small commits with clear messages. Pull before you commit.
- If something is ambiguous, pick the simplest option that keeps the demo working and leave a `// TODO(decide):` note.
