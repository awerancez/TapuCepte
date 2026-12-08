import type { CSSProperties } from "react";
import type { Ton } from "@/lib/degerleme";

export type CubukVerisi = {
  min: number;
  ort: number;
  max: number;
  ilan: number;
  ton: Ton;
  yorum: string;
  n?: number;
  ortEtiket?: string;
  ornek?: boolean;
};

const TON: Record<Ton, { nokta: string; yazi: string; yorum: string }> = {
  yesil: { nokta: "bg-emerald-600", yazi: "text-emerald-700", yorum: "bg-emerald-50 text-emerald-900 ring-emerald-200" },
  mavi: { nokta: "bg-blue-700", yazi: "text-blue-800", yorum: "bg-blue-50 text-blue-900 ring-blue-200" },
  turuncu: { nokta: "bg-orange-500", yazi: "text-orange-700", yorum: "bg-orange-50 text-orange-900 ring-orange-200" },
  kirmizi: { nokta: "bg-rose-600", yazi: "text-rose-700", yorum: "bg-rose-50 text-rose-900 ring-rose-200" },
};

const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";

// Etiketin kart dışına taşmaması için kenarlara yakın konumlarda hizayı değiştirir
function hiza(pos: number): { stil: CSSProperties; sinif: string } {
  if (pos < 16) return { stil: { left: `${pos}%` }, sinif: "text-left" };
  if (pos > 84) return { stil: { right: `${100 - pos}%` }, sinif: "text-right" };
  return { stil: { left: `${pos}%`, transform: "translateX(-50%)" }, sinif: "text-center" };
}

export default function BirimFiyatCubugu({ v }: { v: CubukVerisi }) {
  const t = TON[v.ton];
  let lo = Math.min(v.min, v.ort, v.max, v.ilan);
  let hi = Math.max(v.min, v.ort, v.max, v.ilan);
  const aralik = hi - lo || Math.max(hi * 0.1, 1);
  lo -= aralik * 0.08;
  hi += aralik * 0.08;
  const p = (x: number) => Math.max(0, Math.min(100, ((x - lo) / (hi - lo)) * 100));
  const pMin = p(v.min);
  const pOrt = p(v.ort);
  const pMax = p(v.max);
  const pIlan = p(v.ilan);
  const hIlan = hiza(pIlan);
  const hMin = hiza(pMin);
  const hOrt = hiza(pOrt);

  return (
    <div>
      <div
        role="img"
        aria-label={`Bu ilanın m² fiyatı ${tl(v.ilan)}; en düşük emsal ${tl(v.min)}; ortalama ${tl(v.ort)}.`}
        className="rounded-2xl bg-slate-50 px-4 pb-4 pt-3 ring-1 ring-slate-100"
      >
        {/* Bu ilanın fiyatı: çubuğun üstünde */}
        <div className="relative h-12">
          <div className={"absolute top-0 whitespace-nowrap " + hIlan.sinif} style={hIlan.stil}>
            <div className="text-[11px] font-medium text-slate-500">Bu ilanın m² fiyatı</div>
            <div className={"text-sm font-bold " + t.yazi}>{tl(v.ilan)}</div>
          </div>
        </div>

        {/* Çubuk */}
        <div className="relative h-3 rounded-full bg-slate-200">
          <div
            className="absolute inset-y-0 rounded-full bg-blue-200"
            style={{ left: `${pMin}%`, width: `${Math.max(pMax - pMin, 1.5)}%` }}
          />
          <div className="absolute -top-1 h-5 w-1 -translate-x-1/2 rounded bg-slate-500" style={{ left: `${pMin}%` }} title="En düşük emsal" />
          <div className="absolute -top-1.5 h-6 w-1 -translate-x-1/2 rounded bg-blue-950" style={{ left: `${pOrt}%` }} title="Ortalama" />
          <div
            className={"absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow ring-4 ring-white " + t.nokta}
            style={{ left: `${pIlan}%` }}
            title="Bu ilan"
          />
        </div>

        {/* En düşük ve ortalama: çubuğun altında, iki ayrı satırda (çakışmasın diye) */}
        <div className="relative mt-2 h-[4.5rem]">
          <div className={"absolute top-0 whitespace-nowrap " + hMin.sinif} style={hMin.stil}>
            <div className="text-[11px] font-medium text-slate-500">En düşük emsal m² fiyatı</div>
            <div className="text-sm font-bold text-slate-700">{tl(v.min)}</div>
          </div>
          <div className={"absolute top-9 whitespace-nowrap " + hOrt.sinif} style={hOrt.stil}>
            <div className="text-[11px] font-medium text-slate-500">{v.ortEtiket ?? "Bölge ortalaması"}</div>
            <div className="text-sm font-bold text-blue-950">{tl(v.ort)}</div>
          </div>
        </div>

        <p className="mt-1 text-[11px] text-slate-400">
          Emsal aralığı: {tl(v.min)} – {tl(v.max)} (m² başına){v.n ? ` · ${v.n} ilan` : ""}
          {v.ornek ? " · demo değeri" : ""}
        </p>
      </div>

      <p className={"mt-3 rounded-xl px-4 py-3 text-sm font-medium ring-1 ring-inset " + t.yorum}>{v.yorum}</p>
    </div>
  );
}
