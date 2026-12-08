import Link from "next/link";
import Gorsel from "@/components/Gorsel";
import IlanYonetim from "@/components/IlanYonetim";
import SadeceGiris from "@/components/SadeceGiris";
import FavoriButonu from "@/components/FavoriButonu";
import { uyduGorselUrl } from "@/lib/gorsel";
import type { AcikIlan, KartIlani } from "@/lib/tipler";

// yonetim verilirse (ve kullanıcı giriş yapmışsa) Düzenle/Kaldır satırı görünür
export default function IlanKarti({ ilan: i, yonetim }: { ilan: KartIlani; yonetim?: AcikIlan }) {
  const fotoSayisi = i.fotograflar?.length ?? 0;
  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border bg-white text-slate-900 shadow-sm transition hover:shadow-md">
      <Link href={`/ilan/${i.id}`} className="block flex-1">
        <div className="relative h-40 overflow-hidden">
          <Gorsel
            src={i.fotograflar?.[0] ?? uyduGorselUrl(i.merkez)}
            alt={`${i.mahalle} ${i.nitelik}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span className="absolute bottom-3 left-3 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">
            {i.m2.toLocaleString("tr-TR")} m²
          </span>
          {i.dogrulandi === false && (
            <span className="absolute bottom-3 right-3 rounded-lg bg-amber-400 px-2 py-1 text-xs font-bold text-amber-950">
              Doğrulanmadı
            </span>
          )}
          {fotoSayisi > 1 && (
            <span className="absolute left-3 top-3 rounded-lg bg-black/60 px-2 py-1 text-xs font-bold text-white">
              📷 {fotoSayisi}
            </span>
          )}
        </div>
        <div className="p-4">
          <div className="text-xs font-semibold text-slate-400">
            {i.il} / {i.ilce} / {i.mahalle}
          </div>
          <div className="mt-1 font-bold text-slate-900">
            {i.mahalle} Mahallesinde {i.m2.toLocaleString("tr-TR")} m² {i.imar} {i.nitelik}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Ada/Parsel: {i.ada}/{i.parsel} · İlan No: {i.ilanNo}
          </div>
          <div className="mt-4 flex items-end justify-between border-t pt-3">
            <div>
              <div className="text-[10px] font-bold text-slate-400">M² BİRİM</div>
              <div className="font-bold text-slate-900">{Math.round(i.fiyat / i.m2).toLocaleString("tr-TR")} TL</div>
            </div>
            <div className="text-xl font-extrabold text-emerald-600">{i.fiyat.toLocaleString("tr-TR")} TL</div>
          </div>
        </div>
      </Link>

      <FavoriButonu ilanId={i.id} sinif="absolute right-3 top-3 z-10" />

      {yonetim && (
        <SadeceGiris>
          <div className="flex flex-wrap gap-2 border-t bg-slate-50 px-4 py-3">
            <IlanYonetim ilan={yonetim} boyut="kart" />
          </div>
        </SadeceGiris>
      )}
    </div>
  );
}
