"use client";
import { useMemo } from "react";

// TEMSİLİ QR görünümü: gerçek veri taşımaz, telefonla okunmaz.
const N = 25;

function mulberry32(tohum: number) {
  let a = tohum;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BLOKLAR: [number, number][] = [
  [0, 0],
  [N - 7, 0],
  [0, N - 7],
];

function yolUret(seed: number): string {
  const rnd = mulberry32(seed * 9973 + 17);
  const parcalar: string[] = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let dolu: boolean | null = null;
      for (const [ox, oy] of BLOKLAR) {
        const lx = x - ox;
        const ly = y - oy;
        if (lx >= -1 && lx <= 7 && ly >= -1 && ly <= 7) {
          if (lx < 0 || lx > 6 || ly < 0 || ly > 6) dolu = false;
          else dolu = lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);
          break;
        }
      }
      if (dolu === null) dolu = rnd() > 0.52;
      if (dolu) parcalar.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  return parcalar.join("");
}

export default function QrKod({ seed, className }: { seed: number; className?: string }) {
  const d = useMemo(() => yolUret(seed), [seed]);
  return (
    <svg
      viewBox={`-2 -2 ${N + 4} ${N + 4}`}
      className={className}
      role="img"
      aria-label="Temsili QR kod"
      shapeRendering="crispEdges"
    >
      <rect x={-2} y={-2} width={N + 4} height={N + 4} fill="#ffffff" />
      <path d={d} fill="#0f172a" />
    </svg>
  );
}
