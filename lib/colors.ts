import type { ColorName } from "./levels/types";

/**
 * One palette for both views, so a colour is the same colour whether it is drawn as a
 * strand or as water (which matters in Equi, where the board flips between the two).
 * Saturated, close to the original sprites' primaries, but tuned so neighbouring
 * hues (teal/blue, red/pink, yellow/green) stay apart.
 */
export const HEX: Record<ColorName, string> = {
  red: "#e4202e",
  yellow: "#ffcc12",
  green: "#1cc43c",
  teal: "#10c8d8",
  blue: "#2a44ee",
  pink: "#e22fc4",
  black: "#22223a",
  white: "#ffffff",
  none: "transparent",
};

/** Water uses the same colours as the strands. */
export const WATER = HEX;

export const colorLabel = (c: ColorName) => (c === "none" ? "empty" : c);
