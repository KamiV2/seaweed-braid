import { OPEN, TILT, simulate, step, type Tile } from "./engine";
import { cellKey, type ColorName, type Level } from "./levels/types";

export interface Solution {
  tiles: Tile[][];
  /** label sent into each column (free taps filled in) */
  top: number[];
}

export interface Analysis {
  /** fewest tilts the player must place, or null if none within the cap */
  minTilts: number | null;
  /** solutionsByTilts[k] = winning boards that use exactly k player tilts */
  solutionsByTilts: number[];
  /** a winning board that uses minTilts tilts */
  example: Solution | null;
  /** the board wins before the player touches anything */
  solvedAtStart: boolean;
  /** the search ran out of time; counts beyond the minimum may be incomplete */
  timedOut: boolean;
}

export function isWin(level: Level, tiles: Tile[][], top: number[]): boolean {
  const sim = simulate(tiles, top, level.left);
  const color = (v: number) => level.colorOf[v] ?? "none";
  return (
    sim.bottom.every((v, j) => color(v) === level.target.bottom[j]) &&
    sim.right.every((v, i) => color(v) === level.target.right[i])
  );
}

/** The state between two cells of a row-major sweep. */
interface State {
  idx: number;
  /** value crossing each column boundary between the current and the next row */
  front: number[];
  /** value crossing the boundary between the current and the next cell of the row */
  carry: number;
  /** forward search only: free-tap colours still to place */
  rem: number[];
}
interface Move {
  next: State;
  cost: number;
  tile: Tile;
  /** for cells in row 0: the label that enters from the top */
  top?: number;
}
interface Search {
  start: State;
  done: (s: State) => boolean;
  won: (s: State) => boolean;
  moves: (s: State) => Move[];
  lowerBound: (s: State) => number;
  /** the cell a move from this state decides */
  cell: (s: State) => [number, number];
}

/**
 * Exhaustive search over every tile (and every free tap), memoised on the state
 * between two cells and the tilt budget left.
 *
 * Levels whose colours each name a single label (all of Waterfall) are searched
 * backwards from the targets: the outputs then fix every value on the board's edge
 * and free taps cost nothing to explore. Seaweed, where one colour (white) covers
 * many strands, is searched forwards from the inputs.
 */
export function analyse(level: Level, opts: { cap?: number; timeoutMs?: number } = {}): Analysis {
  const cap = opts.cap ?? level.maxTilts + 2;
  const deadline = Date.now() + (opts.timeoutMs ?? 30_000);
  const R = level.rows;
  const C = level.cols;
  const color = (v: number): ColorName => level.colorOf[v] ?? "none";

  const result: Analysis = {
    minTilts: null,
    solutionsByTilts: Array(cap + 1).fill(0),
    example: null,
    solvedAtStart: false,
    timedOut: false,
  };
  if (level.top.every((t) => t !== null)) {
    const tiles = Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => level.fixed[cellKey(i, j)] ?? OPEN));
    result.solvedAtStart = isWin(level, tiles, level.top as number[]);
  }

  const colors = Object.values(level.colorOf);
  const injective = new Set(colors).size === colors.length;
  const search = injective ? backward(level) : forward(level);
  if (!search) return result;

  const memo = new Map<string, number[]>();
  let timedOut = false;
  const keyOf = (s: State, b: number) => `${s.idx}|${s.front.join(",")}|${s.carry}|${s.rem.join(",")}|${b}`;

  /** res[k] = completions from this state using exactly k more tilts (k <= budget) */
  function rec(s: State, budget: number): number[] {
    const res: number[] = Array(budget + 1).fill(0);
    if (search!.lowerBound(s) > budget) return res;
    if (search!.done(s)) {
      if (search!.won(s)) res[0] = 1;
      return res;
    }
    const key = keyOf(s, budget);
    const hit = memo.get(key);
    if (hit) return hit;
    if (timedOut || Date.now() > deadline) {
      timedOut = true;
      return res;
    }
    for (const m of search!.moves(s)) {
      if (m.cost > budget) continue;
      const sub = rec(m.next, budget - m.cost);
      for (let k = 0; k < sub.length; k++) res[k + m.cost] += sub[k];
    }
    memo.set(key, res);
    return res;
  }

  // 1. The minimum, with growing budgets: small budgets prune hard and run fast.
  let min = -1;
  for (let b = 0; b <= cap && !timedOut; b++) {
    memo.clear();
    if (rec(search.start, b)[b] > 0) min = b;
    if (min >= 0) break;
  }
  if (min < 0) {
    result.timedOut = timedOut;
    return result;
  }
  result.minTilts = min;

  // 2. One example at the minimum (the memo still holds that search).
  const tiles: Tile[][] = Array.from({ length: R }, () => Array(C).fill(OPEN));
  const top: number[] = Array(C).fill(0);
  let s = search.start;
  let budget = min;
  while (!search.done(s)) {
    const [i, j] = search.cell(s);
    const m = search.moves(s).find((m) => m.cost <= budget && rec(m.next, budget - m.cost)[budget - m.cost] > 0)!;
    tiles[i][j] = m.tile;
    if (m.top !== undefined) top[j] = m.top;
    budget -= m.cost;
    s = m.next;
  }
  result.example = { tiles, top };

  // 3. Full counts up to the cap (best effort on big boards).
  memo.clear();
  timedOut = false;
  const counts = rec(search.start, cap);
  result.timedOut = timedOut;
  result.solutionsByTilts = timedOut ? result.solutionsByTilts.map((_, k) => (k === min ? 1 : 0)) : counts;
  return result;
}

const fixedTile = (level: Level, i: number, j: number) => level.fixed[cellKey(i, j)];

/**
 * A row whose left input is no larger than anything that can reach it passes that
 * input straight through unless the player tilts something in it, so every such row
 * whose target differs from its left input costs at least one tilt.
 */
function rowBounds(level: Level, reachable: number[]) {
  const color = (v: number): ColorName => level.colorOf[v] ?? "none";
  // A fixed tilt already does the job for free, so such rows are left out.
  const hasFixedTilt = level.left.map((_, r) =>
    Array.from({ length: level.cols }, (_, c) => fixedTile(level, r, c)).includes(TILT),
  );
  const minimal = level.left.map(
    (l, r) => !hasFixedTilt[r] && [...level.left.slice(0, r), ...reachable].every((v) => l <= v),
  );
  const needs = level.left.map((l, r) => minimal[r] && color(l) !== level.target.right[r]);
  return { minimal, needs };
}

function forward(level: Level): Search | null {
  const R = level.rows;
  const C = level.cols;
  const color = (v: number): ColorName => level.colorOf[v] ?? "none";
  const fixedTops = level.top.filter((t): t is number => t !== null);
  const free = C - fixedTops.length;

  // Free taps must supply exactly the colours the targets need beyond the fixed inputs.
  const labelOf = new Map<ColorName, number>();
  for (const [k, c] of Object.entries(level.colorOf)) if (!labelOf.has(c)) labelOf.set(c, Number(k));
  const need = new Map<number, number>();
  let ok = true;
  const bump = (c: ColorName, d: number) => {
    const l = labelOf.get(c);
    if (l === undefined) ok = false;
    else need.set(l, (need.get(l) ?? 0) + d);
  };
  [...level.target.bottom, ...level.target.right].forEach((c) => bump(c, 1));
  [...level.left, ...fixedTops].forEach((l) => bump(color(l), -1));
  const palette = free ? [...need.keys()].filter((l) => need.get(l)! > 0).sort((a, b) => a - b) : [];
  const tapCounts = palette.map((l) => need.get(l)!);
  if ([...need.values()].some((n) => n < 0) || tapCounts.reduce((a, b) => a + b, 0) !== free) ok = false;
  if (!ok) return null;

  const { minimal, needs } = rowBounds(level, [...fixedTops, ...palette]);
  const after = needs.map((_, r) => needs.slice(r + 1).filter(Boolean).length);

  return {
    start: { idx: 0, front: Array(C).fill(0), carry: 0, rem: tapCounts },
    done: (s) => s.idx === R * C,
    won: (s) => s.front.every((v, j) => color(v) === level.target.bottom[j]),
    cell: (s) => [Math.floor(s.idx / C), s.idx % C],
    lowerBound: (s) => {
      const i = Math.floor(s.idx / C);
      if (i >= R) return 0;
      const l = s.idx % C === 0 ? level.left[i] : s.carry;
      return after[i] + (minimal[i] && l === level.left[i] && needs[i] ? 1 : 0);
    },
    moves: (s) => {
      const i = Math.floor(s.idx / C);
      const j = s.idx % C;
      const left = j === 0 ? level.left[i] : s.carry;
      const tops: [number, number[]][] = [];
      if (i === 0 && level.top[j] === null) {
        s.rem.forEach((n, k) => {
          if (n > 0) {
            const rem = s.rem.slice();
            rem[k]--;
            tops.push([palette[k], rem]);
          }
        });
      } else {
        tops.push([i === 0 ? (level.top[j] as number) : s.front[j], s.rem]);
      }
      const fixed = fixedTile(level, i, j);
      const out: Move[] = [];
      for (const [top, rem] of tops) {
        for (const tile of fixed !== undefined ? [fixed] : [OPEN, TILT]) {
          const f = step(tile, top, left);
          if (j === C - 1 && color(f.right) !== level.target.right[i]) continue;
          const front = s.front.slice();
          front[j] = f.down;
          out.push({
            next: { idx: s.idx + 1, front, carry: j === C - 1 ? 0 : f.right, rem },
            cost: tile === TILT && fixed === undefined ? 1 : 0,
            tile,
            top: i === 0 ? top : undefined,
          });
        }
      }
      return out;
    },
  };
}

/** Backwards from the targets: only valid when every colour is exactly one label. */
function backward(level: Level): Search | null {
  const R = level.rows;
  const C = level.cols;
  const labelOf = new Map<ColorName, number>();
  for (const [k, c] of Object.entries(level.colorOf)) labelOf.set(c, Number(k));
  const targetBottom = level.target.bottom.map((c) => labelOf.get(c));
  const targetRight = level.target.right.map((c) => labelOf.get(c));
  if ([...targetBottom, ...targetRight].some((l) => l === undefined)) return null;
  const allowedTop = (j: number, t: number) =>
    level.top[j] === null ? level.tapCycle.includes(t) : level.top[j] === t;

  const { minimal, needs } = rowBounds(level, level.tapCycle.length ? level.tapCycle : (level.top as number[]));
  const before = needs.map((_, r) => needs.slice(0, r).filter(Boolean).length);
  const last = R * C - 1;

  // idx counts down from the bottom-right cell; idx === -1 means the top edge.
  return {
    start: { idx: last, front: targetBottom as number[], carry: targetRight[R - 1] as number, rem: [] },
    done: (s) => s.idx < 0,
    won: () => true,
    cell: (s) => [Math.floor(s.idx / C), s.idx % C],
    lowerBound: (s) => {
      if (s.idx < 0) return 0;
      const i = Math.floor(s.idx / C);
      // Going backwards, a carry other than the row's minimal left input can only
      // become that input through a tilt in this row.
      return before[i] + (minimal[i] && s.carry !== level.left[i] ? 1 : 0);
    },
    moves: (s) => {
      const i = Math.floor(s.idx / C);
      const j = s.idx % C;
      const d = s.front[j];
      const r = s.carry;
      // Inputs (top, left) that produce (down = d, right = r) on each kind of tile.
      const pre: [Tile, number, number][] = [];
      const fixed = fixedTile(level, i, j);
      const tiles = fixed !== undefined ? [fixed] : [OPEN, TILT];
      if (tiles.includes(OPEN)) {
        if (r <= d) pre.push([OPEN, d, r]); // passed straight through
        if (d > r) pre.push([OPEN, r, d]); // swapped because left was larger
      }
      if (tiles.includes(TILT)) pre.push([TILT, r, d]);
      const out: Move[] = [];
      for (const [tile, top, left] of pre) {
        if (j === 0 && left !== level.left[i]) continue;
        if (i === 0 && !allowedTop(j, top)) continue;
        const front = s.front.slice();
        front[j] = top;
        const carry = j > 0 ? left : i > 0 ? (targetRight[i - 1] as number) : 0;
        out.push({
          next: { idx: s.idx - 1, front, carry, rem: [] },
          cost: tile === TILT && fixed === undefined ? 1 : 0,
          tile,
          top: i === 0 ? top : undefined,
        });
      }
      return out;
    },
  };
}
