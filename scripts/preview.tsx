/**
 * Renders boards to a static HTML page for visual review, with no clicking needed.
 * Each level appears at its start position and solved (using the solver's example),
 * in every view it can be shown in.
 *
 *   npx tsx scripts/preview.tsx [chapter[:level,level]] ... > out/_preview.html
 *   e.g. npx tsx scripts/preview.tsx waterfall:1,2,16 equi:1
 */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Board } from "../components/Board";
import { OPEN, simulate, type Tile } from "../lib/engine";
import { chapters } from "../lib/levels";
import { cellKey, type Level, type View } from "../lib/levels/types";
import { analyse } from "../lib/solver";

const args = process.argv.slice(2);
const picks = args.length ? args : chapters.map((c) => c.id);

function board(level: Level, view: View, tiles: Tile[][], top: number[], caption: string) {
  const sim = simulate(tiles, top, level.left);
  const svg = renderToStaticMarkup(
    <Board level={level} view={view} tiles={tiles} top={top} sim={sim} won={false} onTile={() => {}} onTap={() => {}} />,
  );
  return `<figure class="pv"><figcaption>${caption}</figcaption>${svg}</figure>`;
}

const parts: string[] = [];
for (const pick of picks) {
  const [id, nums] = pick.split(":");
  const chapter = chapters.find((c) => c.id === id)!;
  const levels = nums ? nums.split(",").map((n) => chapter.levels[Number(n) - 1]) : chapter.levels;
  for (const level of levels) {
    const views: View[] = level.canToggleView ? ["seaweed", "waterfall"] : [level.view];
    const start = Array.from({ length: level.rows }, (_, i) =>
      Array.from({ length: level.cols }, (_, j) => level.fixed[cellKey(i, j)] ?? OPEN),
    );
    const startTop = level.top.map((t) => t ?? 0);
    const ex = analyse(level, { timeoutMs: 20_000 }).example;
    for (const view of views) {
      const name = `${chapter.id} ${level.index + 1} · ${view}`;
      parts.push(board(level, view, start, startTop, `${name} · start`));
      if (ex) parts.push(board(level, view, ex.tiles, ex.top, `${name} · solved`));
    }
  }
}

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
process.stdout.write(`<!doctype html><html><head><meta charset="utf-8"><style>${css}
.pvwrap{display:flex;flex-wrap:wrap;gap:24px;padding:24px;align-items:flex-start}
.pv{margin:0;width:460px}.pv figcaption{font:12px monospace;opacity:.7;margin-bottom:6px}
.pv .board{width:100%;max-height:none;min-height:0}</style></head>
<body><div class="pvwrap">${parts.join("")}</div></body></html>`);
