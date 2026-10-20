"use client";
import { useEffect, useRef, useState } from "react";
import Gorsel from "@/components/Gorsel";

export type FotoDurumu = { dosyalar: File[]; urller: string[] };

const MAX_TOPLAM = 8;
const MAX_BOYUT = 5 * 1024 * 1024;
const IZINLI = ["image/jpeg", "image/png", "image/webp"];

export default function FotoSecici({
  durum,
  onChange,
}: {
  durum: FotoDurumu;
  onChange: (d: FotoDurumu) => void;
}) {
  const [urlGiris, setUrlGiris] = useState("");
  const [mesaj, setMesaj] = useState("");
  const [onizleme, setOnizleme] = useState<string[]>([]);
  const dosyaRef = useRef<HTMLInputElement>(null);
  const toplam = durum.dosyalar.length + durum.urller.length;

  useEffect(() => {
    const u = durum.dosyalar.map((f) => URL.createObjectURL(f));
    setOnizleme(u);
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  }, [durum.dosyalar]);

  function dosyaSec(e: React.ChangeEvent<HTMLInputElement>) {
    const secilen = Array.from(e.target.files ?? []);
    e.target.value = "";
    const gecerli: File[] = [];
    const sorunlar: string[] = [];
    for (const f of secilen) {
      if (!IZINLI.includes(f.type)) sorunlar.push(`"${f.name}" JPG, PNG veya WebP değil.`);
      else if (f.size > MAX_BOYUT) sorunlar.push(`"${f.name}" 5 MB'tan büyük.`);
      else if (toplam + gecerli.length >= MAX_TOPLAM) {
        sorunlar.push(`En fazla ${MAX_TOPLAM} fotoğraf eklenebilir.`);
        break;
      } else gecerli.push(f);
    }
    setMesaj(sorunlar.join(" "));
    if (gecerli.length) onChange({ ...durum, dosyalar: [...durum.dosyalar, ...gecerli] });
  }

  function urlEkle() {
    const u = urlGiris.trim();
    if (!u) return;
    try {
      const p = new URL(u);
      if (p.protocol !== "http:" && p.protocol !== "https:") throw new Error();
    } catch {
      return setMesaj("Geçerli bir adres girin (https://... ile başlamalı).");
    }
    if (u.length > 500) return setMesaj("Adres çok uzun.");
    if (durum.urller.includes(u)) return setMesaj("Bu adres zaten eklendi.");
    if (toplam >= MAX_TOPLAM) return setMesaj(`En fazla ${MAX_TOPLAM} fotoğraf eklenebilir.`);
    setMesaj("");
    onChange({ ...durum, urller: [...durum.urller, u] });
    setUrlGiris("");
  }

  const girdi =
    "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs font-bold text-slate-600">İLAN FOTOĞRAFLARI ({toplam}/{MAX_TOPLAM})</label>
        <button
          type="button"
          onClick={() => dosyaRef.current?.click()}
          className="text-xs font-bold bg-slate-900 text-white px-3 py-2 rounded-lg"
        >
          Dosya seç
        </button>
      </div>
      <input ref={dosyaRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={dosyaSec} />

      <div className="flex gap-2">
        <input
          className={girdi}
          placeholder="veya görsel adresi yapıştırın (https://...)"
          value={urlGiris}
          onChange={(e) => setUrlGiris(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              urlEkle();
            }
          }}
        />
        <button type="button" onClick={urlEkle} className="text-sm font-bold border border-slate-300 px-3 rounded-xl shrink-0">
          Ekle
        </button>
      </div>

      {mesaj && <p className="text-xs text-red-600 mt-2">{mesaj}</p>}

      {toplam > 0 ? (
        <div className="grid grid-cols-4 gap-2 mt-3">
          {durum.dosyalar.map((f, k) => (
            <div key={f.name + k} className="relative h-16 rounded-lg overflow-hidden bg-slate-200">
              <Gorsel src={onizleme[k]} alt={f.name} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => onChange({ ...durum, dosyalar: durum.dosyalar.filter((_, j) => j !== k) })}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-xs leading-none"
                aria-label="Kaldır"
              >
                ✕
              </button>
            </div>
          ))}
          {durum.urller.map((u, k) => (
            <div key={u + k} className="relative h-16 rounded-lg overflow-hidden bg-slate-200">
              <Gorsel src={u} alt="Bağlantıdan eklenen görsel" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => onChange({ ...durum, urller: durum.urller.filter((_, j) => j !== k) })}
                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-xs leading-none"
                aria-label="Kaldır"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-400 mt-2">Fotoğraf eklemezseniz ilanda parselin uydu görüntüsü gösterilir.</p>
      )}
    </div>
  );
}
