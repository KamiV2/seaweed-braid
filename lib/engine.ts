/**
 * The one rule behind every chapter.
 *
 * A board is a grid of tiles. Each tile has one input entering from the top and one
 * from the left, and sends one value down and one value right. Values are integer
 * labels: in Seaweed they name strands, in Waterfall they rank how heavy a colour of
 * water is (0 = no water).
 *
 * - An open tile lets the inputs pass straight through (top goes down, left goes
 *   right) unless the left value is larger, in which case they swap. Seaweed reads
 *   this as "two strands never cross twice"; Waterfall reads it as "heavier water
 *   falls into a lighter gap".
 * - A tilt tile always swaps: left goes down, top goes right.
 */

export type Tile = 0 | 1;
export const OPEN: Tile = 0;
export const TILT: Tile = 1;

export interface CellFlow {
  /** value entering from the top */
  top: number;
  /** value entering from the left */
  left: number;
  /** value leaving through the bottom */
  down: number;
  /** value leaving through the right */
  right: number;
  /** true when the inputs swapped (top went right, left went down) */
  swapped: boolean;
}

export interface Simulation {
  bottom: number[];
  right: number[];
  flows: CellFlow[][];
}

export function step(tile: Tile, top: number, left: number): CellFlow {
  const swapped = tile === TILT || left > top;
  return swapped
    ? { top, left, down: left, right: top, swapped }
    : { top, left, down: top, right: left, swapped };
}

export function simulate(tiles: Tile[][], top: number[], left: number[]): Simulation {
  const frontier = top.slice();
  const right: number[] = [];
  const flows = tiles.map((row, i) => {
    let carry = left[i];
    const rowFlows = row.map((tile, j) => {
      const f = step(tile, frontier[j], carry);
      frontier[j] = f.down;
      carry = f.right;
      return f;
    });
    right.push(carry);
    return rowFlows;
  });
  return { bottom: frontier, right, flows };
}
