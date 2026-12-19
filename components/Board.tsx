"use client";

import type { KeyboardEvent } from "react";
import { HEX, WATER, colorLabel } from "@/lib/colors";
import { TILT, type CellFlow, type Simulation, type Tile } from "@/lib/engine";
import { cellKey, type ColorName, type Level, type View } from "@/lib/levels/types";

const S = 100; // one cell, in SVG units

interface Props {
  level: Level;
  view: View;
  tiles: Tile[][];
  top: number[];
  sim: Simulation;
  won: boolean;
  onTile: (row: number, col: number) => void;
  onTap: (col: number) => void;
}

export function Board({ level, view, tiles, top, sim, won, onTile, onTap }: Props) {
  const { rows, cols } = level;
  const color = (v: number): ColorName => level.colorOf[v] ?? "none";
  const W = (cols + 2) * S;
  const H = (rows + 2) * S;
  const water = view === "waterfall";
  const Flow = water ? WaterCell : StrandCell;

  return (
    <svg
      className={`board ${view}${won ? " won" : ""}`}
      shapeRendering="crispEdges"
      style={{ maxWidth: W }}
      viewBox={`0 0 ${W} ${H}`}
      role="group"
      aria-label={`${rows} by ${cols} board`}
    >
      {/* tiles */}
      {tiles.map((row, i) =>
        row.map((tile, j) => {
          const x = (j + 1) * S;
          const y = (i + 1) * S;
          const fixed = level.fixed[cellKey(i, j)] !== undefined;
          const f = sim.flows[i][j];
          const press = () => !fixed && onTile(i, j);
          return (
            <g
              key={cellKey(i, j)}
              className={`cell${fixed ? " fixed" : ""}${tile === TILT ? " tilted" : ""}`}
              transform={`translate(${x} ${y})`}
              role="button"
              tabIndex={fixed ? -1 : 0}
              aria-label={`Row ${i + 1}, column ${j + 1}: ${tile === TILT ? "tilted" : f.swapped ? "open, automatic turn" : "open, straight"}${fixed ? ", fixed" : ""}`}
              aria-pressed={tile === TILT}
              aria-disabled={fixed}
              onClick={press}
              onKeyDown={(e: KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  press();
                }
              }}
            >
              <rect className="tile-bg" x={2} y={2} width={96} height={96} />
              <Flow f={f} color={color} />
              {tile === TILT && (water ? <Ramp /> : <TiltMark />)}
            </g>
          );
        }),
      )}

      {/* inputs */}
      {top.map((v, j) => {
        const free = level.top[j] === null;
        return (
          <Input
            key={`t${j}`}
            x={(j + 1.5) * S}
            y={0.5 * S}
            dir="down"
            color={color(v)}
            water={water}
            free={free}
            onClick={free ? () => onTap(j) : undefined}
            label={`Column ${j + 1} input: ${colorLabel(color(v))}${free ? " (tap to change)" : ""}`}
          />
        );
      })}
      {level.left.map((v, i) => (
        <Input
          key={`l${i}`}
          x={0.5 * S}
          y={(i + 1.5) * S}
          dir="right"
          color={color(v)}
          water={water}
          free={false}
          label={`Row ${i + 1} input: ${colorLabel(color(v))}`}
        />
      ))}

      {/* outputs */}
      {sim.bottom.map((v, j) => (
        <Output
          key={`b${j}`}
          x={(j + 1.5) * S}
          y={(rows + 1.5) * S}
          dir="down"
          got={color(v)}
          want={level.target.bottom[j]}
          water={water}
        />
      ))}
      {sim.right.map((v, i) => (
        <Output
          key={`r${i}`}
          x={(cols + 1.5) * S}
          y={(i + 1.5) * S}
          dir="right"
          got={color(v)}
          want={level.target.right[i]}
          water={water}
        />
      ))}
    </svg>
  );
}

/* ---------- strands ---------- */

const STRAND = 20;

function Strand({ d, c }: { d: string; c: ColorName }) {
  if (c === "none") return <path d={d} className="strand ghost" />;
  return (
    <>
      {(c === "white" || c === "yellow") && <path d={d} className="strand-edge" strokeWidth={STRAND + 4} />}
      <path d={d} className="strand" stroke={HEX[c]} strokeWidth={STRAND} />
    </>
  );
}

const V = `M${S / 2} 0V${S}`;
const Hz = `M0 ${S / 2}H${S}`;
// Stepped elbows share the same ports as the straight tracks.
const ArcTR = "M50 0V20H60V35H75V45H90V50H100";
const ArcLB = "M0 50H20V60H35V75H45V90H50V100";

function StrandCell({ f, color }: { f: CellFlow; color: (v: number) => ColorName }) {
  if (f.swapped) {
    return (
      <>
        <Strand d={ArcTR} c={color(f.top)} />
        <Strand d={ArcLB} c={color(f.left)} />
      </>
    );
  }
  // A crossing: the strand from the top passes over the one from the left.
  return (
    <>
      <Strand d={Hz} c={color(f.left)} />
      <path d={`M${S / 2} ${S * 0.22}V${S * 0.78}`} className="strand-gap" strokeWidth={STRAND + 14} />
      <Strand d={V} c={color(f.top)} />
    </>
  );
}

function TiltMark() {
  return <path className="tilt-mark" d={`M${S * 0.2} ${S * 0.2}L${S * 0.8} ${S * 0.8}`} />;
}

/* ---------- water ---------- */

const WATER_WIDTH = 44;

function Water({ d, c }: { d: string; c: ColorName }) {
  if (c === "none") return null;
  return (
    <g fill="none" strokeLinejoin="bevel">
      <path d={d} stroke="#173146" strokeWidth={WATER_WIDTH + 6} />
      <path d={d} stroke={WATER[c]} strokeWidth={WATER_WIDTH} />
    </g>
  );
}

function WaterCell({ f, color }: { f: CellFlow; color: (v: number) => ColorName }) {
  const top = color(f.top);
  const left = color(f.left);
  if (f.swapped) {
    return (
      <>
        <Water d={ArcTR} c={top} />
        <Water d={ArcLB} c={left} />
      </>
    );
  }
  // A crossing: the falling water is the heavier one (or equal), so the lighter
  // water running sideways is drawn on top of it. Light water floats.
  return (
    <>
      <Water d={V} c={top} />
      {top !== "none" && left !== "none" && (
        <path d="M18 50H82" className="strand-gap water-gap" strokeWidth={WATER_WIDTH + 16} />
      )}
      <Water d={Hz} c={left} />
    </>
  );
}

const ramp = `M20 15H30${"v5h5".repeat(10)}V75H70${"v-5h-5".repeat(10)}Z`;

export function Ramp() {
  return <path d={ramp} fill="#b67c50" stroke="#173146" strokeWidth={4} />;
}

function Tap({ color }: { color: ColorName }) {
  return (
    <>
      <Water d="M0 10V50" c={color} />
      <path
        className="bead"
        fill="#a0b9be"
        d="M-9 -24H9V-19H15V-11H22V8H17V17H-17V8H-22V-11H-15V-19H-9Z"
      />
      <path className="bead" fill={color === "none" ? "#eef4f4" : WATER[color]} d="M-13 1H13V12H-13Z" />
    </>
  );
}

function Pool({ color }: { color: ColorName }) {
  return (
    <>
      <path className="bead" fill="#eef4f4" d="M-25 -17H25V5H21V14H16V21H-16V14H-21V5H-25Z" />
      {color !== "none" && (
        <>
          <path fill={WATER[color]} d="M-22 -7H-12V-10H2V-7H22V4H18V13H14V19H-14V13H-18V4H-22Z" />
          <path fill="#f7fbfa" d="M-13 -3H-2V0H-13Z" />
        </>
      )}
    </>
  );
}

function Bead({ color }: { color: ColorName }) {
  return (
    <path
      className={color === "none" ? "bead empty" : "bead"}
      fill={HEX[color]}
      d="M-10 -23h20v4h7v7h5v24h-5v7h-7v4h-20v-4h-7v-7h-5v-24h5v-7h7z"
    />
  );
}

/* ---------- edges ---------- */

function Input(props: {
  x: number;
  y: number;
  dir: "down" | "right";
  color: ColorName;
  water: boolean;
  free: boolean;
  label: string;
  onClick?: () => void;
}) {
  const { x, y, dir, color, water, free, label, onClick } = props;
  if (dir === "right" && color === "none") return null;
  const rot = dir === "down" ? 0 : -90;
  const interactive = onClick
    ? {
        role: "button",
        tabIndex: 0,
        onClick,
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        },
      }
    : { role: "img" };
  return (
    <g
      className={`input${free ? " free" : ""}`}
      transform={`translate(${x} ${y}) rotate(${rot})`}
      aria-label={free ? label : label + ", fixed"}
      {...interactive}
    >
      {free && <rect className="free-ring" x={-44} y={-44} width={88} height={88} />}
      {water ? (
        <Tap color={color} />
      ) : (
        <>
          <Strand d={`M0 0V${S / 2}`} c={color} />
          <Bead color={color} />
        </>
      )}
      {free && (
        <path
          transform="translate(26 -20)"
          fill="#ffdf60"
          d="M-3 -9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z"
        />
      )}
    </g>
  );
}

function Output(props: {
  x: number;
  y: number;
  dir: "down" | "right";
  got: ColorName;
  want: ColorName;
  water: boolean;
}) {
  const { x, y, dir, got, want, water } = props;
  const ok = got === want;
  const label = `${dir === "down" ? "Bottom" : "Right"} output: ${colorLabel(got)}, needs ${colorLabel(want)}`;
  const lead = dir === "down" ? "M0 -50V0" : "M-50 0H0";
  const frame = "M-35 -35H35V35H-35Z";
  return (
    <g transform={`translate(${x} ${y})`} role="img" aria-label={label + (ok ? ", matched" : ", unmatched")}>
      <path d={frame} fill="#f7fbfa" />
      {water ? (
        <>
          <Water d={lead} c={got} />
          <Pool color={got} />
        </>
      ) : (
        <>
          <Strand d={lead} c={got} />
          <Bead color={got} />
        </>
      )}
      {/* A target that should stay empty gets no border at all. */}
      {want !== "none" && (
        <>
          <path d={frame} fill="none" stroke="#304657" strokeWidth="14" />
          <path d={frame} fill="none" stroke={HEX[want]} strokeWidth="10" />
        </>
      )}
      {!ok && (
        <path
          transform="translate(34 34)"
          fill="#ffb431"
          stroke="#331d14"
          strokeWidth="2"
          d="M-3 -8H3V-5H6V-2H9V2H6V5H3V8H-3V5H-6V2H-9V-2H-6V-5H-3Z"
        />
      )}
    </g>
  );
}
