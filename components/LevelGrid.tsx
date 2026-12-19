"use client";

import Link from "next/link";
import type { Chapter } from "@/lib/levels";
import { useProgress } from "@/lib/progress";

export function LevelGrid({ chapter }: { chapter: Chapter }) {
  const { isOpen, isSolved } = useProgress();
  return (
    <ol className="levels">
      {chapter.levels.map((level) => {
        const open = isOpen(level);
        const solved = isSolved(level);
        const label = `Level ${level.index + 1}${level.title.startsWith("Level") ? "" : `: ${level.title}`}`;
        return (
          <li key={level.id}>
            {open ? (
              <Link
                href={`/${chapter.id}/${level.index + 1}/`}
                className={`level${solved ? " solved" : ""}`}
                aria-label={`${label}${solved ? " (solved)" : ""}`}
                title={level.title}
              >
                {level.index + 1}
              </Link>
            ) : (
              <span className="level locked" aria-label={`${label} (locked)`}>
                {level.index + 1}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
