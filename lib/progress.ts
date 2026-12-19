"use client";

import { useSyncExternalStore } from "react";
import { chapters } from "./levels";
import type { ChapterId, Level } from "./levels/types";

/**
 * Progress lives in localStorage as the set of solved level ids per chapter. A level
 * is open once the one before it is solved.
 */
const KEY = "seaweed-braid/progress/v1";

type Solved = Partial<Record<ChapterId, string[]>>;
interface Snapshot {
  ready: boolean;
  solved: Solved;
}

const SERVER: Snapshot = { ready: false, solved: {} };
let current: Snapshot = SERVER;
const listeners = new Set<() => void>();

function load(): Snapshot {
  let solved: Solved = {};
  try {
    const raw = localStorage.getItem(KEY);
    solved = raw ? JSON.parse(raw) : migrateLegacyCookie();
    if (!raw) localStorage.setItem(KEY, JSON.stringify(solved));
  } catch {
    solved = {};
  }
  return { ready: true, solved };
}

/**
 * The three original sites shared one cookie on kamiv2.github.io:
 * maxLevel={"seaweed": n, "waterfall": n, "equi": n}, n being the furthest level
 * reached (0-based). Carry that over so returning players keep their place.
 */
function migrateLegacyCookie(): Solved {
  const match = document.cookie.match(/(?:^|;\s*)maxLevel=([^;]*)/);
  if (!match) return {};
  try {
    const old = JSON.parse(decodeURIComponent(match[1])) as Record<string, number>;
    const solved: Solved = {};
    // Seaweed ids keep the original level numbers; Waterfall kept its order.
    const reached = (n: unknown) => Math.max(0, Number(n) || 0);
    const sea = reached(old.seaweed);
    solved.seaweed = chapters[0].levels.map((l) => l.id).filter((id) => Number(id.slice(1)) <= sea);
    solved.waterfall = chapters[1].levels.slice(0, reached(old.waterfall)).map((l) => l.id);
    return solved;
  } catch {
    return {};
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!current.ready) current = load();
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      current = load();
      listeners.forEach((l) => l());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress() {
  const snap = useSyncExternalStore(
    subscribe,
    () => (current.ready ? current : (current = load())),
    () => SERVER,
  );
  const isSolved = (level: Level) => snap.solved[level.chapter]?.includes(level.id) ?? false;
  const solvedCount = (id: ChapterId) => {
    const ids = new Set(chapters.find((c) => c.id === id)!.levels.map((l) => l.id));
    return (snap.solved[id] ?? []).filter((x) => ids.has(x)).length;
  };
  /**
   * Chapters open one after the other: each needs every level of the one before it.
   * A chapter the player already has progress in stays open (e.g. carried over from
   * the original sites, where each chapter stood alone).
   */
  const isChapterOpen = (id: ChapterId): boolean => {
    const i = chapters.findIndex((c) => c.id === id);
    if (i <= 0 || solvedCount(id) > 0) return true;
    const prev = chapters[i - 1];
    return isChapterOpen(prev.id) && solvedCount(prev.id) === prev.levels.length;
  };
  const isOpen = (level: Level) => {
    if (isSolved(level)) return true;
    if (!isChapterOpen(level.chapter)) return false;
    if (level.index === 0) return true;
    const chapter = chapters.find((c) => c.id === level.chapter)!;
    return isSolved(chapter.levels[level.index - 1]);
  };
  return { ready: snap.ready, isSolved, isOpen, isChapterOpen, solvedCount };
}

export function markSolved(level: Level) {
  const list = current.solved[level.chapter] ?? [];
  if (list.includes(level.id)) return;
  current = { ready: true, solved: { ...current.solved, [level.chapter]: [...list, level.id] } };
  localStorage.setItem(KEY, JSON.stringify(current.solved));
  listeners.forEach((l) => l());
}

export function resetProgress() {
  current = { ready: true, solved: {} };
  localStorage.setItem(KEY, JSON.stringify({}));
  listeners.forEach((l) => l());
}
