"use client";
import { useEffect, useState } from "react";
import FavoriIkon from "@/components/FavoriIkon";
import { useFavoriler } from "@/lib/favoriler";

export default function IlanEylemleri({ ilanId, baslik }: { ilanId: string; baslik: string }) {
  const { favoriMi, degistir, hazir } = useFavoriler();
  const fav = hazir && favoriMi(ilanId);
  const [url, setUrl] = useState("");
  const [kopyalandi, setKopyalandi] = useState(false);

  useEffect(() => {
    setUrl(window.location.href);
  }, [ilanId]);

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
      <button
        type="button"
        onClick={() => degistir(ilanId)}
        aria-pressed={fav}
        className={pill + (fav ? " ring-rose-200" : "")}
      >
        <FavoriIkon dolu={fav} className={"h-5 w-5 " + (fav ? "text-rose-500" : "text-slate-400")} />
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
