import type { Tile } from "../engine";
import {
  cellKey,
  type ChapterId,
  type ColorName,
  type Level,
  type SeaweedSpec,
  type View,
  type WaterfallSpec,
} from "./types";

function fixedMap(fixed: [number, number, Tile][] = []): Record<string, Tile> {
  return Object.fromEntries(fixed.map(([r, c, t]) => [cellKey(r, c), t]));
}

/**
 * Seaweed strands are labelled by where they enter: top column j is j + 1, left row i
 * is -(i + 1). Every top strand therefore outranks every left strand, and strands
 * further right / further down outrank their neighbours.
 */
export function seaweedLevel(
  spec: SeaweedSpec,
  chapter: ChapterId,
  index: number,
  view: View = "seaweed",
): Level {
  const rows = spec.left.length;
  const cols = spec.top.length;
  const colorOf: Record<number, ColorName> = {};
  const top = spec.top.map((color, j) => {
    colorOf[j + 1] = color;
    return j + 1;
  });
  const left = spec.left.map((color, i) => {
    colorOf[-(i + 1)] = color;
    return -(i + 1);
  });
  check(spec.id, spec.bottom.length === cols && spec.right.length === rows, "target size");
  return {
    id: spec.id,
    chapter,
    index,
    title: spec.title ?? `Level ${index + 1}`,
    hint: spec.hint,
    rows,
    cols,
    top,
    left,
    colorOf,
    tapCycle: [],
    target: { bottom: spec.bottom, right: spec.right },
    maxTilts: spec.maxTilts,
    fixed: fixedMap(spec.fixed),
    view,
    canToggleView: chapter === "equi",
  };
}

/** Water labels are weights: 0 is no water, palette[k] is k + 1. */
export function waterfallLevel(
  spec: WaterfallSpec,
  chapter: ChapterId,
  index: number,
  view: View = "waterfall",
): Level {
  const colorOf: Record<number, ColorName> = { 0: "none" };
  const labelOf = new Map<ColorName, number>([["none", 0]]);
  spec.palette.forEach((color, k) => {
    colorOf[k + 1] = color;
    labelOf.set(color, k + 1);
  });
  const label = (color: ColorName) => {
    const l = labelOf.get(color);
    check(spec.id, l !== undefined, `colour ${color} is not in the palette`);
    return l!;
  };
  const top = Array.from({ length: spec.cols }, (_, j) => {
    const color = spec.top?.[j] ?? null;
    return color === null ? null : label(color);
  });
  check(spec.id, spec.bottom.length === spec.cols && spec.right.length === spec.rows, "target size");
  [...spec.bottom, ...spec.right].forEach(label);
  return {
    id: spec.id,
    chapter,
    index,
    title: spec.title ?? `Level ${index + 1}`,
    hint: spec.hint,
    rows: spec.rows,
    cols: spec.cols,
    top,
    left: Array.from({ length: spec.rows }, (_, i) => label(spec.left?.[i] ?? "none")),
    colorOf,
    tapCycle: [0, ...spec.palette.map((_, k) => k + 1)],
    target: { bottom: spec.bottom, right: spec.right },
    maxTilts: spec.maxTilts,
    fixed: fixedMap(spec.fixed),
    view,
    canToggleView: chapter === "equi",
  };
}

function check(id: string, ok: boolean, what: string) {
  if (!ok) throw new Error(`level ${id}: bad ${what}`);
}
