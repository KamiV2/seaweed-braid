import { seaweedLevel, waterfallLevel } from "./build";
import { equi } from "./equi";
import { seaweed } from "./seaweed";
import type { ChapterId, Level } from "./types";
import { waterfall } from "./waterfall";

export interface Chapter {
  id: ChapterId;
  number: number;
  title: string;
  tagline: string;
  levels: Level[];
}

export const chapters: Chapter[] = [
  {
    id: "seaweed",
    number: 1,
    title: "Seaweed Braid",
    tagline: "Untangle the strands.",
    levels: seaweed.map((s, i) => seaweedLevel(s, "seaweed", i)),
  },
  {
    id: "waterfall",
    number: 2,
    title: "Waterfall",
    tagline: "Heavy water sinks.",
    levels: waterfall.map((s, i) => waterfallLevel(s, "waterfall", i)),
  },
  {
    id: "equi",
    number: 3,
    title: "Equi",
    tagline: "Two pictures, one rule.",
    // Alternate the opening view so both pictures get used.
    levels: equi.map((s, i) => waterfallLevel(s, "equi", i, i % 2 === 0 ? "seaweed" : "waterfall")),
  },
];

export function getChapter(id: string): Chapter | undefined {
  return chapters.find((c) => c.id === id);
}
