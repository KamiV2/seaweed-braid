"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HEX, WATER, colorLabel } from "@/lib/colors";
import { OPEN, TILT, simulate, type Tile } from "@/lib/engine";
import { chapters, getChapter } from "@/lib/levels";
import { cellKey, type ColorName, type Level, type View } from "@/lib/levels/types";
import { markSolved, useProgress } from "@/lib/progress";
import { Board, Ramp } from "./Board";

interface BoardState {
  tiles: Tile[][];
  top: number[];
}

const fresh = (level: Level): BoardState => ({
  tiles: Array.from({ length: level.rows }, (_, i) =>
    Array.from({ length: level.cols }, (_, j) => level.fixed[cellKey(i, j)] ?? OPEN),
  ),
  top: level.top.map((t) => t ?? 0),
});

export function Game({ chapterId, index }: { chapterId: string; index: number }) {
  const chapter = getChapter(chapterId)!;
  const level = chapter.levels[index];
  const router = useRouter();
  const progress = useProgress();

  const [history, setHistory] = useState<BoardState[]>(() => [fresh(level)]);
  const [view, setView] = useState<View>(level.view);
  const board = history[history.length - 1];
  const color = useCallback((v: number): ColorName => level.colorOf[v] ?? "none", [level]);

  const sim = useMemo(() => simulate(board.tiles, board.top, level.left), [board, level]);
  const tilts = board.tiles.reduce(
    (n, row, i) => n + row.filter((t, j) => t === TILT && level.fixed[cellKey(i, j)] === undefined).length,
    0,
  );
  const tiltsLeft = level.maxTilts - tilts;
  const matched =
    sim.bottom.every((v, j) => color(v) === level.target.bottom[j]) &&
    sim.right.every((v, i) => color(v) === level.target.right[i]);
  const won = matched && tiltsLeft >= 0;

  // Water still to be placed at the free taps, per colour.
  const taps = useMemo(() => {
    if (!level.top.includes(null)) return [];
    const need = new Map<ColorName, number>();
    const add = (c: ColorName, d: number) => {
      if (c !== "none") need.set(c, (need.get(c) ?? 0) + d);
    };
    [...level.target.bottom, ...level.target.right].forEach((c) => add(c, 1));
    level.left.forEach((v) => add(color(v), -1));
    board.top.forEach((v) => add(color(v), -1));
    return level.tapCycle
      .filter((v) => v !== 0)
      .map((v) => ({ color: color(v), left: need.get(color(v)) ?? 0 }));
  }, [board, level, color]);

  useEffect(() => {
    if (won) markSolved(level);
  }, [won, level]);

  const push = (next: BoardState) => setHistory((h) => [...h, next]);
  const toggleTile = (i: number, j: number) => {
    const tiles = board.tiles.map((r) => r.slice());
    tiles[i][j] = tiles[i][j] === TILT ? OPEN : TILT;
    push({ ...board, tiles });
  };
  const cycleTap = (j: number) => {
    const cycle = level.tapCycle;
    const top = board.top.slice();
    top[j] = cycle[(cycle.indexOf(top[j]) + 1) % cycle.length];
    push({ ...board, top });
  };
  const undo = useCallback(() => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h)), []);
  const reset = useCallback(() => setHistory((h) => (h.length > 1 ? [...h, fresh(level)] : h)), [level]);

  const prev = index > 0 ? `/${chapter.id}/${index}/` : null;
  const nextLevel = chapter.levels[index + 1];
  const nextChapter = chapters[chapters.indexOf(chapter) + 1];
  const nextOpen = Boolean(nextLevel && (won || progress.isOpen(nextLevel)));
  const next = nextLevel ? `/${chapter.id}/${index + 2}/` : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey) return;
      if ((e.key === "z" && (e.metaKey || e.ctrlKey)) || (e.key === "u" && !e.metaKey && !e.ctrlKey)) {
        e.preventDefault();
        undo();
      } else if (e.metaKey || e.ctrlKey) return;
      else if (e.key === "r") reset();
      else if (e.key === "v" && level.canToggleView)
        setView((v) => (v === "seaweed" ? "waterfall" : "seaweed"));
      else if (e.key === "ArrowLeft" && prev) router.push(prev);
      else if (e.key === "ArrowRight" && next && nextOpen) router.push(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, reset, prev, next, nextOpen, router, level.canToggleView]);

  if (progress.ready && !progress.isOpen(level)) {
    return (
      <main className={`game locked ${chapter.id}`}>
        <p>Locked</p>
        <Link className="button" href={`/${chapter.id}/`}>
          Back to {chapter.title}
        </Link>
      </main>
    );
  }

  return (
    <main className={`game ${chapter.id} view-${view}${level.canToggleView ? " toggles" : ""}`}>
      <header className="game-head">
        <Link href={`/${chapter.id}/`} className="crumb">
          ← {chapter.title}
        </Link>
        <h1>
          {level.title}
          <span className="count">
            {index + 1} / {chapter.levels.length}
          </span>
        </h1>
      </header>


      <div className="stage">
        {level.tapCycle.length > 2 && (
          <div className="weights" style={{ visibility: view === "waterfall" ? "visible" : "hidden" }}>
            Light
            {level.tapCycle.slice(1).map((v) => (
              <i key={v} role="img" aria-label={colorLabel(color(v))} style={{ background: WATER[color(v)] }} />
            ))}
            Heavy
          </div>
        )}
        <Board
          level={level}
          view={view}
          tiles={board.tiles}
          top={board.top}
          sim={sim}
          won={won}
          onTile={toggleTile}
          onTap={cycleTap}
        />
      </div>

      <section className="panel" aria-label="Controls">
        <div className="counters">
          <span className={`counter${tiltsLeft < 0 ? " over" : ""}`} title="Tilts left">
            <TiltIcon view={view} />
            <b>{tiltsLeft}</b>
            <span className="sr">Tilts left</span>
          </span>
          {taps.map((t) => (
            <span
              key={t.color}
              className={`counter${t.left < 0 ? " over" : ""}`}
              title={`${colorLabel(t.color)} still to place`}
            >
              <i className="swatch" style={{ background: HEX[t.color] }} />
              <b>{t.left}</b>
              <span className="sr">{colorLabel(t.color)} still to place</span>
            </span>
          ))}
        </div>

        <div className={`status${won ? " win" : ""}`} aria-live="polite">
          {won ? "Solved!" : matched ? "Over limit" : ""}
        </div>

        <div className="actions">
          <button onClick={undo} disabled={history.length < 2} title="Undo (U)">
            ↶ Undo
          </button>
          <button onClick={reset} title="Reset (R)">
            ↻ Reset
          </button>
        </div>

        <nav className="levelnav">
          {prev ? (
            <Link className="button ghost" href={prev} title="Previous level (←)">
              ← Prev
            </Link>
          ) : (
            <span />
          )}
          {level.canToggleView && (
            <button
              className="view-toggle"
              onClick={() => setView(view === "seaweed" ? "waterfall" : "seaweed")}
              aria-label="Water view"
              aria-pressed={view === "waterfall"}
              title="Switch view (V)"
            >
              <span className={view === "seaweed" ? "on" : ""}>Strands</span>
              <b aria-hidden="true">⇄</b>
              <span className={view === "waterfall" ? "on" : ""}>Water</span>
            </button>
          )}
          {next ? (
            nextOpen ? (
              <Link className={`button${won ? " primary pulse" : ""}`} href={next} title="Next level (→)">
                Next →
              </Link>
            ) : (
              <span className="button disabled" aria-disabled="true">
                Next →
              </span>
            )
          ) : won ? (
            nextChapter ? (
              <Link className="button primary pulse" href={`/${nextChapter.id}/`} title={`Chapter ${nextChapter.number}: ${nextChapter.title}`}>
                Next →
              </Link>
            ) : (
              <Link className="button primary pulse" href="/">
                The end ✦
              </Link>
            )
          ) : (
            <span />
          )}
        </nav>
      </section>
    </main>
  );
}

function TiltIcon({ view }: { view: View }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" className="icon-bg" />
      {view === "waterfall" ? (
        <g transform="translate(4 4) scale(.16)" shapeRendering="crispEdges">
          <Ramp />
        </g>
      ) : (
        <path d="M5 5L19 19" className="tilt-mark" strokeWidth="3" />
      )}
    </svg>
  );
}
