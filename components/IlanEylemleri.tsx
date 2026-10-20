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
  const btn = "inline-flex items-center gap-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 rounded-md px-3 py-1.5 text-sm font-semibold";
  const yuvarlak = "w-8 h-8 rounded-full text-white text-sm font-extrabold flex items-center justify-center hover:opacity-85";

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button type="button" onClick={favoriDegistir} className={btn} aria-pressed={fav}>
        <span className={fav ? "text-red-600" : ""}>{fav ? "♥" : "♡"}</span>
        {fav ? "Favorilerimde" : "Favorilerime Ekle"}
      </button>
      <button type="button" onClick={() => window.print()} className={btn}>
        🖨 Yazdır
      </button>
      <span className="flex items-center gap-1.5 ml-1">
        <a href={url ? `https://wa.me/?text=${t}%20${u}` : "#"} target="_blank" rel="noreferrer" aria-label="WhatsApp'ta paylaş" title="WhatsApp" className={yuvarlak + " bg-green-600"}>W</a>
        <a href={url ? `https://www.facebook.com/sharer/sharer.php?u=${u}` : "#"} target="_blank" rel="noreferrer" aria-label="Facebook'ta paylaş" title="Facebook" className={yuvarlak + " bg-blue-700"}>f</a>
        <a href={url ? `https://twitter.com/intent/tweet?url=${u}&text=${t}` : "#"} target="_blank" rel="noreferrer" aria-label="X'te paylaş" title="X" className={yuvarlak + " bg-slate-900"}>X</a>
        <button type="button" onClick={kopyala} aria-label="Bağlantıyı kopyala" title="Bağlantıyı kopyala" className={yuvarlak + " bg-slate-500"}>
          {kopyalandi ? "✓" : "⛓"}
        </button>
      </span>
    </div>
  );
}
