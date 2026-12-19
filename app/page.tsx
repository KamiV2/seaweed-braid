import { Reef } from "@/components/Art";
import { ChapterCard } from "@/components/ChapterCard";
import { chapters } from "@/lib/levels";

export default function Home() {
  return (
    <main className="home">
      <header className="title">
        <h1>
          <span className="sr">Seaweed Braid</span>
          <Reef />
        </h1>
        <p>Select chapter</p>
      </header>
      <ol className="chapters">
        {chapters.map((c) => (
          <li key={c.id}>
            <ChapterCard id={c.id} number={c.number} title={c.title} total={c.levels.length} />
          </li>
        ))}
      </ol>
      <footer className="foot">
        <a href="https://github.com/KamiV2/seaweed-braid">Source on GitHub</a>
      </footer>
    </main>
  );
}
