import type { ChapterId } from "@/lib/levels/types";

// Five-bit rows for the title lettering.
const glyphs: Record<string, number[]> = {
  S: [15, 24, 24, 14, 3, 3, 30],
  E: [31, 24, 24, 30, 24, 24, 31],
  A: [14, 27, 27, 31, 27, 27, 27],
  W: [17, 17, 17, 21, 21, 31, 10],
  D: [30, 27, 27, 27, 27, 27, 30],
  B: [30, 27, 27, 30, 27, 27, 30],
  R: [30, 27, 27, 30, 28, 30, 27],
  I: [31, 4, 4, 4, 4, 4, 31],
};

function word(text: string) {
  return Array.from(text, (letter, i) =>
    glyphs[letter]
      .map((bits, y) =>
        Array.from({ length: 5 }, (_, x) => (bits & (16 >> x) ? `M${6 * i + x} ${y}h1v1h-1z` : "")).join(""),
      )
      .join(""),
  ).join("");
}

export function Reef() {
  return (
    <svg viewBox="0 0 160 56" aria-hidden="true" shapeRendering="crispEdges">
      <defs>
        <g id="kelp">
          <path fill="#103344" d="M0 0v-8h-2v-6h2v-5h2v-6H1v-5h4v7h1v5H4v6H2v3h2v9z" />
          <path fill="#23dd90" d="M1 0v-9h-2v-4h2v-5h2v-8H2v-3h2v7h1v3H3v6H1v3h2V0z" />
        </g>
        <g id="fish">
          <path fill="#103344" d="M0 0h2v1h1v1h1V0h2v-1h6v1h2v2h1v3h-1v1h-2v1H6V6H4V4H3v1H2v1H0z" />
          <path fill="#ff764c" d="M1 1h1v1h1v2H2v1H1zM4 3h1V1h2V0h5v1h1v1h1v2h-1v1h-2v1H7V5H5V4H4z" />
          <path fill="#fff8ca" d="M7 0h2v6H7zM10 1h2v1h-2z" />
          <path fill="#103344" d="M11 2h2v2h-2z" />
        </g>
      </defs>
      <path fill="#9af6eb" d="M0 0h160v56H0z" />
      <path fill="#68e5dd" d="M0 14h13v2h22v-3h23v4h50v-3h34v3h18v39H0z" />
      <path fill="#3acfcf" d="M0 32h24v-3h22v3h72v-4h14v4h28v24H0z" />
      <path fill="#159eaf" d="M0 40h15v3h12v4h17v3h70v-3h14v-4h18v-5h14v18H0z" />
      {[4, 12, 19, 27, 132, 141, 149, 156].map((x, i) => (
        <use
          key={x}
          href="#kelp"
          transform={`translate(${x} 57) scale(${i % 2 ? 1 : -1} ${[1.25, 0.8, 0.5, 0.3, 0.45, 0.65, 1, 1.38][i]})`}
        />
      ))}
      <path fill="#103344" d="M0 49h9v2h9v-1h5v3h12v-1h5v2h21v1h38v-2h19v-2h8v2h12v-3h9v-2h13v8H0z" />
      <use href="#fish" x="24" y="32" />
      <use href="#fish" transform="translate(140 19) scale(-1 1)" />
      <path
        fill="none"
        stroke="white"
        d="M41 29h2v2h-2zM36 21h4v4h-4zM44 15h2v2h-2zM119 14h3v3h-3zM125 8h2v2h-2zM18 9h3v3h-3zM115 37h2v2h-2z"
      />
      {["SEAWEED", "BRAID"].map((line, i) => (
        <g key={line} transform={`translate(${i ? 51 : 39} ${i ? 29 : 9}) scale(2)`}>
          <path d={word(line)} stroke="#103344" strokeWidth="1.6" transform="translate(0 1)" />
          <path d={word(line)} stroke="#103344" strokeWidth="1.6" />
          <path d={word(line)} fill={i ? "#ffdf50" : "#fffdee"} />
        </g>
      ))}
    </svg>
  );
}

export function Badge({ id }: { id: ChapterId }) {
  return (
    <svg className="badge" viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">
      {id === "seaweed" ? (
        <g fill="none" strokeWidth="4">
          <path stroke="#153040" d="M7 2v6h3v3h5v3h2v8M17 2v6h-3v3H9v3H7v8" strokeWidth="6" />
          <path stroke="#ff4949" d="M7 2v6h3v3h5v3h2v8" />
          <path stroke="#153040" d="M17 2v6h-3v3H9v3H7v8" strokeWidth="6" />
          <path stroke="#305cff" d="M17 2v6h-3v3H9v3H7v8" />
        </g>
      ) : id === "waterfall" ? (
        <>
          <path
            fill="#265aff"
            stroke="#153040"
            strokeWidth="2"
            d="M11 3h2v3h2v3h2v3h2v6h-2v2h-3v1h-4v-1H7v-2H5v-6h2V9h2V6h2z"
          />
          <path fill="#94ffff" d="M8 13h2v3h2v2H9v-1H8z" />
        </>
      ) : (
        <path
          fill="#ffe354"
          stroke="#153040"
          strokeWidth="2"
          d="M2 10l6-6v3h13v4H2zM22 14l-6 6v-3H3v-4h19z"
        />
      )}
    </svg>
  );
}
