# A fresh evaluation of the shipped v3 rules

Yang coordinates the evaluation. Ask a person who has never seen the old failures, the generated rules, the catch log or candidate cases to write and label 10–20 new applications. Give them only the pinned ordinance in `laws/v1.txt`, the application fields in `contracts/fields.json`, the agreed staff interpretation in `laws/answers.json` and the `GoldenCase` shape in `contracts/types.ts`. Avoid showing the author the product or prior examples.

## Before running any checker

1. Record the Git revision and the shipped run ID from `data/latest/summary.json`. Keep the rules and staff policy fixed.
2. Ask the author to supply a unique ID, every application field with its declared type, the expected decision, every applicable issue citation and a plain-language rationale based on the ordinance. Use an empty issue list for an approval. If the law and agreed interpretation cannot settle a case, document the uncertainty before deciding whether the case is scorable.
3. Have another person verify the labels against the cited text. Freeze the JSON array in a separate file called `held-out.json`. Record its hash and the case count before opening any predictions. Keep this file separate from the original 28.

## Score the frozen cases only

The comparison command reads a fixed input path and writes several output files. Use a disposable clone so its output stays separate from the shipped dashboard. From the repository root in PowerShell, with the frozen file saved beside the repository, run the following. Choose an unused directory for the clone.

```powershell
$revision = git rev-parse HEAD
$cases = (Resolve-Path ../held-out.json).Path
Get-FileHash -Algorithm SHA256 -LiteralPath $cases
git clone --local --no-checkout . ../codebook-held-out
Set-Location ../codebook-held-out
git restore --source=$revision -- factory scripts contracts data/baseline data/approaches package.json package-lock.json
New-Item -ItemType Directory -Force golden, data/latest, app/src/data/latest | Out-Null
npm ci
Copy-Item -LiteralPath $cases -Destination golden/cases.json
npm run compare
```

The partial checkout brings in the committed checkers and starts with empty output directories. This also avoids a Windows error replacing existing generated app files. No factory run or model call is needed.

Read `data/latest/comparison.json` **in the disposable clone**. Verify `goldenTotal` and the case IDs against the frozen file. For each model report v3 and single-agent strict and lenient counts with their denominators, Wilson intervals, both discordant counts and the paired exact McNemar p-value. Report the new sample separately from the development set. Archive the frozen input, commit, law hash and comparison output together. Once anyone uses these failures to change the factory, reserve another fresh set for the next evaluation.
