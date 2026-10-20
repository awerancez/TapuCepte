"use client";
import { useState, type ReactNode } from "react";

export type Sekme = { kod: string; baslik: string; icerik: ReactNode };

// Sadece açık sekme çizilir; harita gizli sekmede başlatılmaz, böylece boyut hatası olmaz
export default function Sekmeler({ sekmeler }: { sekmeler: Sekme[] }) {
  const [aktif, setAktif] = useState(sekmeler[0]?.kod ?? "");
  const secili = sekmeler.find((s) => s.kod === aktif) ?? sekmeler[0];

  return (
    <div>
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-slate-300 print:hidden">
        {sekmeler.map((s) => {
          const acik = s.kod === secili?.kod;
          return (
            <button
              key={s.kod}
              type="button"
              role="tab"
              aria-selected={acik}
              onClick={() => setAktif(s.kod)}
              className={
                "px-5 py-3 text-sm rounded-t-lg border -mb-px " +
                (acik
                  ? "bg-white border-slate-300 border-b-white text-blue-700 font-extrabold"
                  : "bg-slate-200 border-transparent text-slate-600 font-semibold hover:bg-slate-300")
              }
            >
              {s.baslik}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="bg-white border border-t-0 border-slate-300 rounded-b-lg p-5">
        {secili?.icerik}
      </div>
    </div>
  );
}
