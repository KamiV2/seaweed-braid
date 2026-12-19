import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Game } from "@/components/Game";
import { chapters, getChapter } from "@/lib/levels";

export const dynamicParams = false;

export function generateStaticParams() {
  return chapters.flatMap((c) => c.levels.map((l) => ({ chapter: c.id, level: String(l.index + 1) })));
}

type Params = { params: Promise<{ chapter: string; level: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await params;
  const chapter = getChapter(p.chapter);
  return { title: chapter ? `${chapter.title} ${p.level}` : undefined };
}

export default async function LevelPage({ params }: Params) {
  const p = await params;
  const chapter = getChapter(p.chapter);
  const index = Number(p.level) - 1;
  if (!chapter || !chapter.levels[index]) notFound();
  // Keyed so that moving between levels starts from a fresh board.
  return <Game key={chapter.levels[index].id} chapterId={chapter.id} index={index} />;
}
