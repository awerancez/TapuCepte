"use client";
import { useState } from "react";
import Gorsel from "@/components/Gorsel";

export default function Galeri({ fotograflar, uyduUrl }: { fotograflar: string[]; uyduUrl?: string | null }) {
  const gercek = fotograflar.length > 0;
  const liste = gercek ? fotograflar : uyduUrl ? [uyduUrl] : [];
  const [i, setI] = useState(0);
  const n = liste.length;
  const idx = n ? Math.min(i, n - 1) : 0;
  const git = (d: number) => setI((idx + d + n) % n);

  const ok =
    "absolute top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white text-xl font-bold flex items-center justify-center";

  return (
    <div>
      <div
        className="relative h-72 md:h-96 rounded-xl overflow-hidden bg-slate-200"
        tabIndex={0}
        onKeyDown={(e) => {
          if (n > 1 && e.key === "ArrowLeft") git(-1);
          if (n > 1 && e.key === "ArrowRight") git(1);
        }}
      >
        <Gorsel key={liste[idx] ?? "bos"} src={liste[idx]} alt="İlan görseli" className="absolute inset-0 w-full h-full object-cover" />

        {n > 1 && (
          <>
            <button type="button" onClick={() => git(-1)} className={ok + " left-3"} aria-label="Önceki">‹</button>
            <button type="button" onClick={() => git(1)} className={ok + " right-3"} aria-label="Sonraki">›</button>
            <span className="absolute bottom-3 right-3 z-10 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
              {idx + 1} / {n}
            </span>
          </>
        )}

        {!gercek && (
          <span className="absolute bottom-3 left-3 z-10 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
            {uyduUrl ? "Varsayılan uydu görüntüsü · ilan sahibi fotoğraf eklemedi" : "Fotoğraf eklenmemiş"}
          </span>
        )}
      </div>

      {n > 1 && (
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          {liste.map((u, k) => (
            <button
              key={u + k}
              type="button"
              onClick={() => setI(k)}
              className={
                "shrink-0 w-20 h-14 rounded-lg overflow-hidden border-2 " +
                (k === idx ? "border-emerald-600" : "border-transparent opacity-70 hover:opacity-100")
              }
              aria-label={`Fotoğraf ${k + 1}`}
            >
              <Gorsel src={u} alt={`Küçük resim ${k + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
