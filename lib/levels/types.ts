import type { Tile } from "../engine";

export const COLORS = ["red", "yellow", "green", "teal", "blue", "pink", "black"] as const;
export type Hue = (typeof COLORS)[number];
/** `white` is an unmarked seaweed strand; `none` is no water at all. */
export type ColorName = Hue | "white" | "none";

export type ChapterId = "seaweed" | "waterfall" | "equi";
export type View = "seaweed" | "waterfall";

/** A level as authored. Inputs and targets are written as colours. */
export interface SeaweedSpec {
  id: string;
  title?: string;
  hint?: string;
  /** colour of the strand entering each column from the top */
  top: ColorName[];
  /** colour of the strand entering each row from the left */
  left: ColorName[];
  /** colour that must leave each column at the bottom */
  bottom: ColorName[];
  /** colour that must leave each row on the right */
  right: ColorName[];
  maxTilts: number;
  /** tiles the player cannot change: [row, col, tile] */
  fixed?: [number, number, Tile][];
}

/** Waterfall levels, and the two-view levels of Equi. */
export interface WaterfallSpec {
  id: string;
  title?: string;
  hint?: string;
  rows: number;
  cols: number;
  /** water colours from lightest to heaviest; heavier water sinks below lighter water */
  palette: Hue[];
  /** fixed tap colours; `null` (or a missing array) means the player picks that tap */
  top?: (Hue | "none" | null)[];
  /** water entering each row from the left (default: none) */
  left?: (Hue | "none")[];
  bottom: (Hue | "none")[];
  right: (Hue | "none")[];
  maxTilts: number;
  fixed?: [number, number, Tile][];
}

/** A level as the game and the solver use it: every input is a numeric label. */
export interface Level {
  id: string;
  chapter: ChapterId;
  /** 0-based position in its chapter */
  index: number;
  title: string;
  hint?: string;
  rows: number;
  cols: number;
  /** label entering each column; `null` = a tap the player chooses */
  top: (number | null)[];
  left: number[];
  colorOf: Record<number, ColorName>;
  /** labels a free tap cycles through, starting with "off" */
  tapCycle: number[];
  target: { bottom: ColorName[]; right: ColorName[] };
  maxTilts: number;
  fixed: Record<string, Tile>;
  /** the view the level opens in */
  view: View;
  /** whether the player may flip between the two views */
  canToggleView: boolean;
}

export const cellKey = (r: number, c: number) => `${r},${c}`;
