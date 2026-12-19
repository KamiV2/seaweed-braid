/**
 * Solves every level exhaustively and reports anything that looks wrong:
 * unsolvable levels, levels already solved at the start, tilt budgets with slack,
 * and levels whose minimal solution is not unique.
 *
 *   npm run check-levels            # all chapters
 *   npm run check-levels -- seaweed # one chapter
 */
import { chapters } from "../lib/levels";
import { analyse } from "../lib/solver";

const only = process.argv[2];
let problems = 0;
for (const chapter of chapters) {
  if (only && chapter.id !== only) continue;
  console.log(`\n${chapter.title}`);
  for (const level of chapter.levels) {
    const t0 = Date.now();
    const a = analyse(level, { timeoutMs: Number(process.env.TIMEOUT ?? 60_000) });
    const notes: string[] = [];
    if (a.timedOut) notes.push("TIMED OUT");
    else if (a.minTilts === null) notes.push("UNSOLVABLE within budget");
    else {
      if (a.minTilts > level.maxTilts) notes.push(`needs ${a.minTilts} tilts but budget is ${level.maxTilts}`);
      if (a.minTilts < level.maxTilts) notes.push(`budget slack: ${level.maxTilts - a.minTilts}`);
    }
    if (a.solvedAtStart) notes.push("ALREADY SOLVED at start");
    const atBudget = a.solutionsByTilts.slice(0, level.maxTilts + 1).reduce((x, y) => x + y, 0);
    const bad = notes.some((n) => /UNSOLVABLE|needs|SOLVED|TIMED/.test(n));
    if (bad) problems++;
    console.log(
      [
        bad ? "  ✗" : "  ✓",
        level.id.padEnd(24),
        `${level.rows}x${level.cols}`.padEnd(6),
        `tilts ${level.maxTilts}`.padEnd(9),
        `min ${a.minTilts ?? "-"}`.padEnd(7),
        `wins≤budget ${atBudget}`.padEnd(18),
        `${Date.now() - t0}ms`.padEnd(8),
        notes.join("; "),
      ].join(" "),
    );
  }
}
if (problems) {
  console.error(`\n${problems} level(s) need attention`);
  process.exit(1);
}
