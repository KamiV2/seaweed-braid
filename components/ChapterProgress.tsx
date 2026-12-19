"use client";

import type { ChapterId } from "@/lib/levels/types";
import { useProgress } from "@/lib/progress";

export function ChapterProgress({ id, total }: { id: ChapterId; total: number }) {
  const { ready, solvedCount } = useProgress();
  const n = ready ? solvedCount(id) : 0;
  return (
    <span className="progress" aria-label={`${n} of ${total} solved`}>
      <span className="bar" style={{ width: `${(100 * n) / total}%` }} />
      <span className="label">
        {n} / {total}
      </span>
    </span>
  );
}
