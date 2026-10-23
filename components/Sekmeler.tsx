"use client";
import { useState, type ReactNode } from "react";

export type Sekme = { kod: string; baslik: string; icerik: ReactNode };

// Sadece açık sekme çizilir; harita gizli sekmede başlatılmaz, böylece boyut hatası olmaz
export default function Sekmeler({ sekmeler }: { sekmeler: Sekme[] }) {
  const [aktif, setAktif] = useState(sekmeler[0]?.kod ?? "");
  const secili = sekmeler.find((s) => s.kod === aktif) ?? sekmeler[0];

  return (
    <div>
      <div
        role="tablist"
        className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-slate-200/70 p-1 print:hidden"
      >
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
                "rounded-xl px-5 py-2.5 text-sm transition " +
                (acik
                  ? "bg-white font-semibold text-slate-900 shadow-sm"
                  : "font-medium text-slate-600 hover:bg-white/60 hover:text-slate-900")
              }
            >
              {s.baslik}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="mt-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-7">
        {secili?.icerik}
      </div>
    </div>
  );
}
