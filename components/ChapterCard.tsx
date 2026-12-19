"use client";

import Link from "next/link";
import { Badge } from "@/components/Art";
import { ChapterProgress } from "@/components/ChapterProgress";
import type { ChapterId } from "@/lib/levels/types";
import { useProgress } from "@/lib/progress";

export function ChapterCard(props: { id: ChapterId; number: number; title: string; total: number }) {
  const { id, number, title, total } = props;
  const { ready, isChapterOpen } = useProgress();
  const body = (
    <>
      <Badge id={id} />
      <span className="num">Chapter 0{number}</span>
      <span className="name">{title}</span>
      <ChapterProgress id={id} total={total} />
      <span className={ready && !isChapterOpen(id) ? "play lock" : "play"} aria-hidden="true" />
    </>
  );
  // Until progress has loaded, show later chapters as locked rather than flash them open.
  if (!ready ? number > 1 : !isChapterOpen(id)) {
    return (
      <div className={`chapter-card ${id} locked`} aria-label={`Chapter ${number}: ${title} (locked)`}>
        {body}
      </div>
    );
  }
  return (
    <Link href={`/${id}/`} className={`chapter-card ${id}`}>
      {body}
    </Link>
  );
}
