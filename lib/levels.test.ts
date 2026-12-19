import assert from "node:assert/strict";
import { test } from "node:test";
import { OPEN, TILT, simulate, step } from "./engine";
import { chapters } from "./levels";
import { cellKey } from "./levels/types";
import { analyse, isWin } from "./solver";

test("an open tile passes straight through unless the left value is larger", () => {
  assert.deepEqual(step(OPEN, 2, 1), { top: 2, left: 1, down: 2, right: 1, swapped: false });
  assert.deepEqual(step(OPEN, 1, 1), { top: 1, left: 1, down: 1, right: 1, swapped: false });
  assert.deepEqual(step(OPEN, 1, 2), { top: 1, left: 2, down: 2, right: 1, swapped: true });
});

test("a tilt tile always swaps", () => {
  assert.deepEqual(step(TILT, 2, 1), { top: 2, left: 1, down: 1, right: 2, swapped: true });
});

test("simulate threads values through the grid", () => {
  const sim = simulate(
    [
      [OPEN, TILT],
      [TILT, OPEN],
    ],
    [1, 2],
    [-1, -2],
  );
  assert.deepEqual(sim.bottom, [-2, 1]);
  assert.deepEqual(sim.right, [2, -1]);
});

for (const chapter of chapters) {
  for (const level of chapter.levels) {
    test(`${chapter.id} ${level.index + 1} (${level.id}) needs exactly its tilt budget`, () => {
      const a = analyse(level, { timeoutMs: 20_000 });
      assert.equal(a.timedOut, false, "solver timed out");
      assert.equal(a.solvedAtStart, false, "already solved at the start");
      assert.equal(a.minTilts, level.maxTilts);
      const ex = a.example!;
      assert.ok(isWin(level, ex.tiles, ex.top), "the solver's example does not win");
      const tilts = ex.tiles.flat().filter((t, k) => t === TILT && level.fixed[cellKey(Math.floor(k / level.cols), k % level.cols)] === undefined).length;
      assert.equal(tilts, level.maxTilts);
      level.top.forEach((t, j) => t !== null && assert.equal(ex.top[j], t, "example changed a fixed tap"));
    });
  }
}
