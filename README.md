# Codebook

**AI agents make mistakes when they turn laws into code. Codebook is a software factory that catches them, so a city can trust the software it ships.**

Built at c0mpiled-15 SanFransokyo #3 (Dec 5 2026) for the YC RFS **AI for City Hall**.

- **The factory**: city ordinance in, verified permit-review software out. 8 stations, independent agents (the test writer never sees the code, the code generator never sees the tests), deterministic gates, and a **catch log** of every mistake the agents made.
- **The product**: a permit review copilot. An application goes in, and a review letter comes out, with every issue citing the exact clause.
- **The proof**: single agent vs factory on a hand-verified golden test set.

Full spec: [docs/SPEC.md](docs/SPEC.md)

## Run
```
cp .env.example .env   # add your key + model
npm install
npm run factory -- --law laws/v1.txt
npm run baseline && npm run score
npm run sync
cd app && npm install && npm run dev
```

## How it works
TODO (filled in at 18:30 from the real run)

## What the factory caught
TODO (generated from data/latest/catches.json)
