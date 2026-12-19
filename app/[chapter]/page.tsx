import { Badge } from "@/components/Art";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LevelGrid } from "@/components/LevelGrid";
import { chapters, getChapter } from "@/lib/levels";

export const dynamicParams = false;

export function generateStaticParams() {
  return chapters.map((c) => ({ chapter: c.id }));
}

type Params = { params: Promise<{ chapter: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const chapter = getChapter((await params).chapter);
  return { title: chapter?.title };
}

export default async function ChapterPage({ params }: Params) {
  const chapter = getChapter((await params).chapter);
  if (!chapter) notFound();
  return (
    <main className={`chapter ${chapter.id}`}>
      <Link href="/" className="crumb">
        ← Seaweed Braid
      </Link>
      <header>
        <Badge id={chapter.id} />
        <span className="num">Chapter {chapter.number}</span>
        <h1>{chapter.title}</h1>
      </header>
      <LevelGrid chapter={chapter} />
    </main>
  );
}
