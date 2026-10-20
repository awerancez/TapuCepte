"use client";
import { useState } from "react";

type Risk = { kategori: string; seviye: string; gerekce: string; kaynak: string };
type Sonuc = { genelSeviye: string; ozet: string; riskler: Risk[]; yontem?: string; uyari?: string };

const renk: Record<string, string> = {
  düşük: "bg-emerald-100 text-emerald-800",
  orta: "bg-amber-100 text-amber-800",
  yüksek: "bg-red-100 text-red-800",
  belirsiz: "bg-slate-200 text-slate-700",
};

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export default function RiskAnaliz({ ilanId }: { ilanId: string }) {
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sonuc, setSonuc] = useState<Sonuc | null>(null);
  const [hata, setHata] = useState("");

  async function calistir() {
    setYukleniyor(true);
    setHata("");
    const kontrol = new AbortController();
    const zaman = setTimeout(() => kontrol.abort(), 45000);
    try {
      const r = await fetch("/api/analiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ilanId }),
        signal: kontrol.signal,
      });
      let d: (Partial<Sonuc> & { hata?: string }) | null = null;
      try {
        d = await r.json();
      } catch {
        d = null;
      }
      if (!r.ok || !d || !Array.isArray(d.riskler)) {
        throw new Error(d?.hata || `Sunucu hatası (HTTP ${r.status}). Terminaldeki hata mesajına bakın.`);
      }
      setSonuc(d as Sonuc);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setHata("Analiz zaman aşımına uğradı. Lütfen tekrar deneyin.");
      } else {
        setHata(e instanceof Error ? e.message : "Bilinmeyen bir hata oluştu.");
      }
    } finally {
      clearTimeout(zaman);
      setYukleniyor(false);
    }
  }

  return (
    <div className="bg-white text-slate-900 rounded-2xl border p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h2 className="font-extrabold">Risk Tablosu</h2>
          {sonuc && (
            <span className="text-[11px] font-bold text-slate-400">
              {sonuc.yontem === "yapay-zeka" ? "Yapay zeka analizi" : "Kural tabanlı analiz"}
            </span>
          )}
        </div>
        <button
          onClick={calistir}
          disabled={yukleniyor}
          className="inline-flex items-center gap-2 bg-emerald-600 text-white font-bold px-4 py-2 rounded-xl hover:bg-emerald-700 disabled:opacity-60"
        >
          {yukleniyor && <Spinner />}
          {yukleniyor ? "Analiz ediliyor..." : sonuc ? "Yeniden analiz et" : "Risk analizi yap"}
        </button>
      </div>

      {hata && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm p-3 flex items-start justify-between gap-3">
          <span>{hata}</span>
          <button onClick={calistir} disabled={yukleniyor} className="font-bold underline shrink-0">
            Tekrar dene
          </button>
        </div>
      )}

      {sonuc && (
        <div className={hata ? "mt-4" : ""}>
          {sonuc.uyari && (
            <p className="text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 mb-3">{sonuc.uyari}</p>
          )}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-bold">Genel:</span>
            <span className={"px-2 py-1 rounded-lg text-xs font-bold " + (renk[sonuc.genelSeviye] || renk.belirsiz)}>
              {sonuc.genelSeviye.toUpperCase()}
            </span>
          </div>
          <p className="text-sm text-slate-600 mb-4">{sonuc.ozet}</p>
          <div className="space-y-3">
            {sonuc.riskler.map((r, i) => (
              <div key={i} className="border rounded-xl p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-bold text-sm">{r.kategori}</div>
                  <span className={"px-2 py-1 rounded-lg text-xs font-bold shrink-0 " + (renk[r.seviye] || renk.belirsiz)}>
                    {r.seviye}
                  </span>
                </div>
                <p className="text-sm text-slate-700 mt-1">{r.gerekce}</p>
                <p className="text-xs text-slate-400 mt-1">Kaynak: {r.kaynak}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-4">
            Ön değerlendirmedir, yatırım veya hukuki tavsiye değildir. Tapu, imar ve kısıtları resmi kurumlardan doğrulayın.
          </p>
        </div>
      )}
    </div>
  );
}
