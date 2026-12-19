# Seaweed Braid

A wordless puzzle game in three chapters. Play it at **https://kamiv2.github.io/seaweed-braid/**.

1. **Seaweed Braid**: untangle coloured strands so each one leaves by the edge of its colour.
2. **Waterfall**: choose the taps and place ramps so every bucket fills with the right water.
3. **Equi**: one board, two pictures. Flip between strands and water and see they are the same puzzle.

All three chapters run on one rule (`lib/engine.ts`). Each tile takes a value from the top and one from the left. An open tile passes them straight through unless the left one is larger, in which case they swap. A tilted tile (the player's move) always swaps. Strands never cross twice; heavy water sinks into lighter water. Same rule.

This repo merges the three original sites: this one, `waterfall` and `equi`.

## Development

```sh
npm install
npm run dev            # http://localhost:3000
npm test               # engine tests, and every level is solved and checked
npm run check-levels   # level report: solvable, budget tight, solutions per budget
npm run build          # static export to out/
```

Node 20.9 or newer.

## Layout

| Path | What |
| --- | --- |
| `lib/engine.ts` | The rule, and simulating a board |
| `lib/solver.ts` | Exhaustive solver: fewest tilts, solution counts, an example solution |
| `lib/levels/` | Level data for each chapter, written as colours (`seaweed.ts`, `waterfall.ts`, `equi.ts`) |
| `lib/progress.ts` | Progress in localStorage. Levels open in order, chapters open in order. Carries over progress from the original sites' cookie |
| `components/Board.tsx` | The pixel-art SVG board, in strand and water views |
| `scripts/check-levels.ts` | Level checker. CI fails if a level is unsolvable, already solved, or its budget isn't tight |
| `scripts/preview.tsx` | Renders chosen levels at the start and solved, in every view, to one HTML page for visual review |
| `design/original-art/` | The sprites from the original versions, for reference |

## Adding a level

Add an entry to the chapter's file in `lib/levels/`, then run `npm run check-levels`. A good level has `min` equal to its tilt budget, and ideally exactly one solution at that budget.

## Deploying

Pushing to `main` runs `.github/workflows/deploy.yml`. It tests and builds the site with `NEXT_PUBLIC_BASE_PATH=/seaweed-braid`, then publishes `out/` to the `gh-pages` branch.
