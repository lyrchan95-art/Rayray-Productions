# Snuglings

A cozy pet-collecting game for the phone. Care for a companion, wander through five patched-together old ages, collect 39 creatures, combine two of a kind into something bigger, read and out-talk 25 rivals in the ring, and bring home the five hours that escaped from your clock.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Checks that every id has art, checks types, builds to `dist/` |
| `npm run build:single` | The whole game in one HTML file, in `dist-single/` |
| `npm test` | Unit tests |
| `npm run playthrough` | Nine whole games by script. Add `-- apart` to never combine, or `-- passive` to ignore every prompt |
| `npm run sim` | Balance simulation. Add a number for battles per cell |
| `npm run art` | Redraws the line icons and effects. The rendered art is made in [`art3d/`](art3d/README.md) |

**Replace a picture:** put `petalit.png` beside `src/assets/companions/petalit.webp`. The PNG wins, no code changes. Add `petalit-happy.png`, `-asleep` and `-hurt` for its other faces.

**Reading order:** [design](docs/DESIGN.md), [balance](BALANCE.md), [decisions](DECISIONS.md), [playtests](PLAYTEST.md), [QA](QA_REPORT.md), [roadmap](ROADMAP.md).
