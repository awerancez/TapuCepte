"use client";
import { useEffect, useState } from "react";

const ANAHTAR = "tapucepte:favoriler";

function favoriOku(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(ANAHTAR) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export default function IlanEylemleri({ ilanId, baslik }: { ilanId: string; baslik: string }) {
  const [fav, setFav] = useState(false);
  const [url, setUrl] = useState("");
  const [kopyalandi, setKopyalandi] = useState(false);

  useEffect(() => {
    setUrl(window.location.href);
    setFav(favoriOku().includes(ilanId));
  }, [ilanId]);

  function favoriDegistir() {
    const liste = favoriOku();
    const yeni = liste.includes(ilanId) ? liste.filter((x) => x !== ilanId) : [...liste, ilanId];
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify(yeni));
    } catch {
      /* depolama kapalıysa sessizce geç */
    }
    setFav(yeni.includes(ilanId));
  }

  async function kopyala() {
    const adres = url || window.location.href;
    try {
      await navigator.clipboard.writeText(adres);
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 1600);
    } catch {
      window.prompt("Bağlantıyı kopyalayın:", adres);
    }
  }

  const u = encodeURIComponent(url);
  const t = encodeURIComponent(baslik);

  const pill =
    "inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 hover:shadow-md";
  const yuvarlak =
    "flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold text-white transition hover:scale-105 hover:shadow-md";

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button type="button" onClick={favoriDegistir} className={pill} aria-pressed={fav}>
        <span className={fav ? "text-rose-500" : "text-slate-400"}>{fav ? "♥" : "♡"}</span>
        {fav ? "Favorilerimde" : "Favorilere ekle"}
      </button>
      <button type="button" onClick={() => window.print()} className={pill}>
        <span className="text-slate-400">🖨</span> Yazdır
      </button>
      <div className="flex items-center gap-1.5 rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200">
        <span className="pl-3 pr-1 text-xs font-medium text-slate-500">Paylaş</span>
        <a href={url ? `https://wa.me/?text=${t}%20${u}` : "#"} target="_blank" rel="noreferrer" aria-label="WhatsApp'ta paylaş" title="WhatsApp" className={yuvarlak + " bg-emerald-500"}>W</a>
        <a href={url ? `https://www.facebook.com/sharer/sharer.php?u=${u}` : "#"} target="_blank" rel="noreferrer" aria-label="Facebook'ta paylaş" title="Facebook" className={yuvarlak + " bg-blue-600"}>f</a>
        <a href={url ? `https://twitter.com/intent/tweet?url=${u}&text=${t}` : "#"} target="_blank" rel="noreferrer" aria-label="X'te paylaş" title="X" className={yuvarlak + " bg-slate-900"}>X</a>
        <button type="button" onClick={kopyala} aria-label="Bağlantıyı kopyala" title="Bağlantıyı kopyala" className={yuvarlak + " bg-slate-400"}>
          {kopyalandi ? "✓" : "⛓"}
        </button>
      </div>
    </div>
  );
}
