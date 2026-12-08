"use client";
import { useState } from "react";
import FormatliSayiInput from "@/components/FormatliSayiInput";
import { kaksOku, gabariOku, insaatHesapla, KAKS_ONERILER, KAT_YUKSEKLIGI } from "@/lib/imarHesap";

type Props = { m2: number; fiyat: number; kaks?: string; gabari?: string };

const sayi = (n: number, d = 2) => n.toLocaleString("tr-TR", { maximumFractionDigits: d });
const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";
const kaksYaz = (k: number) => k.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const girdi =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/30";

function Kutu({ ad, deger, alt, vurgu }: { ad: string; deger: string | null; alt?: string; vurgu?: boolean }) {
  return (
    <div className={"rounded-xl px-4 py-3 ring-1 " + (vurgu && deger ? "bg-blue-50 ring-blue-100" : "bg-slate-50 ring-slate-100")}>
      <div className="text-xs text-slate-500">{ad}</div>
      <div className={"mt-1 text-lg font-bold tracking-tight " + (deger ? (vurgu ? "text-blue-900" : "text-slate-900") : "text-sm font-normal text-slate-400")}>
        {deger ?? "Belirtilmemiş"}
      </div>
      {alt && <div className="mt-0.5 text-[11px] leading-snug text-slate-400">{alt}</div>}
    </div>
  );
}

export default function ImarPotansiyeli({ m2, fiyat, kaks, gabari }: Props) {
  const kaksIlan = kaksOku(kaks);
  const gab = gabariOku(gabari);
  const katIlan = gab.kat;
  const ilanHesap = kaksIlan !== null ? insaatHesapla(m2, fiyat, kaksIlan, katIlan ?? undefined) : null;
  const eksik = kaksIlan === null || katIlan === null;

  const [kaksGiris, setKaksGiris] = useState(kaksIlan !== null ? kaksYaz(kaksIlan) : "0,60");
  const [katSim, setKatSim] = useState<number>(katIlan ?? 2);
  const kSim = kaksOku(kaksGiris);
  const sim = kSim !== null ? insaatHesapla(m2, fiyat, kSim, katSim) : null;

  const katAlt =
    katIlan === null
      ? gabari ? "Gabariden kat çıkarılamadı" : "Gabari belirtilmemiş"
      : gab.metre !== null
        ? `Gabari ${sayi(gab.metre)} m ÷ ${KAT_YUKSEKLIGI.toFixed(1).replace(".", ",")} m kat yüksekliği`
        : "İlanda kat adedi olarak belirtilmiş";

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">İmar ve İnşaat Potansiyeli Analizi</h2>
        {!eksik && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            İlan beyanına göre
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-500">
        KAKS (emsal) ve gabariye göre arsanın inşaat potansiyeli ve inşaat m² başına arsa maliyeti.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Kutu
          ad="Toplam inşaat alanı"
          deger={ilanHesap ? `${sayi(ilanHesap.toplam)} m²` : null}
          alt={
            kaksIlan !== null
              ? `${sayi(m2)} m² × KAKS ${kaksYaz(kaksIlan)}${ilanHesap?.katBasina ? ` · kat başına ≈ ${sayi(ilanHesap.katBasina)} m²` : ""}`
              : "KAKS belirtilmemiş"
          }
          vurgu
        />
        <Kutu ad="Tahmini maksimum kat sayısı" deger={katIlan !== null ? `${katIlan} kat` : null} alt={katAlt} />
        <Kutu
          ad="İnşaat m² başına arsa maliyeti"
          deger={ilanHesap?.birim ? `${tl(ilanHesap.birim)}/m²` : null}
          alt={ilanHesap ? `${tl(fiyat)} ÷ ${sayi(ilanHesap.toplam)} m²` : "KAKS belirtilmemiş"}
          vurgu
        />
      </div>

      {eksik && (
        <div className="mt-5 rounded-2xl bg-amber-50/60 p-4 ring-1 ring-amber-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-800">Kendi senaryonu dene</h3>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-semibold text-amber-800">Senaryo</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            İlanda {kaksIlan === null && katIlan === null ? "KAKS ve gabari" : kaksIlan === null ? "KAKS" : "gabari/kat"} belirtilmemiş.
            Farklı bir KAKS ve kat adedi seçerek yatırım senaryonuzu hesaplayın.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_9rem]">
            <div>
              <label htmlFor="sim-kaks" className="mb-1.5 block text-xs font-semibold text-slate-600">KAKS (emsal)</label>
              <div className="flex flex-wrap items-center gap-2">
                {KAKS_ONERILER.map((k) => {
                  const aktif = kSim !== null && Math.abs(kSim - k) < 1e-9;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setKaksGiris(kaksYaz(k))}
                      aria-pressed={aktif}
                      className={
                        "rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition " +
                        (aktif ? "bg-blue-700 text-white ring-blue-700" : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50")
                      }
                    >
                      {kaksYaz(k)}
                    </button>
                  );
                })}
                <FormatliSayiInput id="sim-kaks" className={girdi + " w-28"} ondalik={2} maxHane={2} value={kaksGiris} onChange={setKaksGiris} placeholder="ör. 0,45" />
              </div>
            </div>
            <div>
              <label htmlFor="sim-kat" className="mb-1.5 block text-xs font-semibold text-slate-600">Kat adedi</label>
              <select id="sim-kat" className={girdi} value={katSim} onChange={(e) => setKatSim(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((k) => (
                  <option key={k} value={k}>{k} kat</option>
                ))}
              </select>
            </div>
          </div>

          {kSim === null ? (
            <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
              Geçerli bir KAKS girin (0 ile 10 arasında, ör. 0,45).
            </p>
          ) : (
            sim && (
              <>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Kutu ad="Maksimum inşaat alanı" deger={`${sayi(sim.toplam)} m²`} alt={`${sayi(m2)} m² × ${kaksYaz(kSim)}`} vurgu />
                  <Kutu ad="İnşaat m² başına arsa maliyeti" deger={sim.birim ? `${tl(sim.birim)}/m²` : null} vurgu />
                  <Kutu ad="Kat başına alan" deger={sim.katBasina ? `${sayi(sim.katBasina)} m²` : null} alt={`${katSim} kat için`} />
                  <Kutu ad="Gereken taban oturumu (TAKS)" deger={sim.taks !== null ? sayi(sim.taks) : null} alt="KAKS ÷ kat adedi" />
                </div>
                {sim.mumkunDegil && (
                  <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-inset ring-rose-200">
                    Seçilen kat adedi bu KAKS için yetersiz: kat başına alan arsanın tamamından büyük çıkıyor. Kat adedini artırın.
                  </p>
                )}
              </>
            )
          )}
        </div>
      )}

      <p className="mt-4 text-xs leading-relaxed text-slate-400">
        KAKS ve gabari ilan sahibinin beyanıdır, doğrulanmamıştır. Hesaplanan alan emsale dahil alandır; TAKS, çekme mesafeleri ve plan
        notları sonucu değiştirebilir. Kat sayısı {KAT_YUKSEKLIGI.toFixed(1).replace(".", ",")} m kat yüksekliği varsayımıyla hesaplanır.
        İmar durumu belgesini belediyeden alın.
      </p>
    </section>
  );
}
