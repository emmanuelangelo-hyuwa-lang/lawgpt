# Timeline (JST, Dec 5)

E = Emmanuel + Claude Code (factory). P = Partner + ChatGPT Pro/Codex (law, golden tests, UI).

| Time | E | P | Sync point |
|---|---|---|---|
| 16:00 to 16:20 | Push this repo to GitHub, invite P, add `.env`. Prompt 1 (skeleton + parser) | Step 1: find the real law, save `laws/v1.txt` | |
| 16:20 to 16:35 | Both: write `contracts/fields.json` from the law | Both | **Fields locked** |
| 16:35 to 17:30 | Prompts 2 and 3 (LLM stations, runner, repair, trace) | Step 3: golden set (verify every case by hand, about 35 min). Then Step 4: UI on sample fixtures | |
| **17:30** | Factory runs end to end on the real law | Dashboard + review page work on fixtures | **Merge 1:** E pushes `app/src/data/latest`, P pulls and sees real data |
| 17:30 to 18:30 | Prompt 4: baseline + scoreboard. Fix catches/trace quality | Trace page, catch diff view, replay animation, Vercel deploy | |
| **18:30** | Prompt 5: clean run, push | Pull, fix real-data issues, deploy | **Merge 2** |
| **19:00** | **Feature freeze.** No new features, only bug fixes | | |
| 19:00 to 19:45 | Record the video (voiceover) | Record the video (screen) | |
| 19:45 to 20:10 | README + screenshots | Final deploy, check links | |
| 20:10 | **Submit** (video + GitHub URL). Leave 20 min of slack | | Deadline 20:30 |

If you're behind at 17:30: hard-code the broken station's output as JSON, keep the pipeline moving, and note it honestly in the README.
