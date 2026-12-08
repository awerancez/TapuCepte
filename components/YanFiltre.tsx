"use client";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  IMAR_FILTRELERI,
  filtreQuery,
  filtreAktif,
  type Filtre,
} from "@/lib/filtre";

type KonumOge = { il: string; ilce: string; mahalle: string };

type Props = {
  filtre: Filtre;
  ilanKonumlari: KonumOge[];
  toplamSayi: number;
};

export default function YanFiltre({ filtre, ilanKonumlari, toplamSayi }: Props) {
  const router = useRouter();

  const [il, setIl] = useState(filtre.il);
  const [ilce, setIlce] = useState(filtre.ilce);
  const [mahalle, setMahalle] = useState(filtre.mahalle);
  const [minFiyat, setMinFiyat] = useState(filtre.minFiyat);
  const [maxFiyat, setMaxFiyat] = useState(filtre.maxFiyat);
  const [minM2, setMinM2] = useState(filtre.minM2);
  const [maxM2, setMaxM2] = useState(filtre.maxM2);
  const [imar, setImar] = useState<string[]>(filtre.imar);
  const [adaParsel, setAdaParsel] = useState(filtre.q);

  // Mevcut ilanlardan dinamik İl -> İlçe -> Mahalle seçenekleri üret
  const iller = useMemo(
    () => Array.from(new Set(ilanKonumlari.map((x) => x.il).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr")),
    [ilanKonumlari]
  );

  const ilceler = useMemo(() => {
    const kaynak = il ? ilanKonumlari.filter((x) => x.il === il) : ilanKonumlari;
    return Array.from(new Set(kaynak.map((x) => x.ilce).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr"));
  }, [ilanKonumlari, il]);

  const mahalleler = useMemo(() => {
    const kaynak = ilanKonumlari.filter((x) => (!il || x.il === il) && (!ilce || x.ilce === ilce));
    return Array.from(new Set(kaynak.map((x) => x.mahalle).filter(Boolean))).sort((a, b) => a.localeCompare(b, "tr"));
  }, [ilanKonumlari, il, ilce]);

  function imarDegistir(kod: string) {
    setImar((prev) => (prev.includes(kod) ? prev.filter((k) => k !== kod) : [...prev, kod]));
  }

  function uygula(e: FormEvent) {
    e.preventDefault();
    const yeni: Filtre = {
      q: adaParsel.trim(),
      il,
      ilce,
      mahalle,
      minFiyat,
      maxFiyat,
      minM2,
      maxM2,
      imar,
    };
    const qs = filtreQuery(yeni);
    router.push(qs ? `/?${qs}` : "/");
  }

  function sifirla() {
    setIl("");
    setIlce("");
    setMahalle("");
    setMinFiyat("");
    setMaxFiyat("");
    setMinM2("");
    setMaxM2("");
    setImar([]);
    setAdaParsel("");
    router.push("/");
  }

  const inputCls =
    "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 transition focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20";
  const selectCls =
    "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:bg-slate-50 disabled:text-slate-400";

  return (
    <aside className="w-full shrink-0 lg:w-64">
      <div className="space-y-3">
        {/* 1. Kategori Ağacı */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="text-xs font-bold text-blue-800">Emlak</div>
          <div className="mt-1 pl-3 text-xs font-semibold text-blue-700">Arsa & Tarla</div>
          <div className="mt-1 pl-6 text-xs font-bold text-slate-900">
            Satılık <span className="font-normal text-slate-400">({toplamSayi})</span>
          </div>
        </div>

        {/* 2. Harita Görünümü Kartı */}
        <Link
          href="/harita"
          className="group relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-slate-200 via-blue-50 to-slate-200 p-4 shadow-sm transition hover:border-blue-400 hover:shadow-md"
        >
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-blue-800 shadow-sm ring-1 ring-slate-200/80 transition group-hover:bg-blue-700 group-hover:text-white">
            <svg className="h-3.5 w-3.5 text-rose-600 group-hover:text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
            </svg>
            Harita Görünümü
          </span>
        </Link>

        {/* 3. Ana Filtre Formu */}
        <form onSubmit={uygula} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {/* Adres */}
          <div className="border-b border-slate-100 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Adres</span>
              <span className="text-[11px] font-semibold text-blue-700">Türkiye</span>
            </div>
            <div className="space-y-2">
              <select
                aria-label="İl seçin"
                value={il}
                onChange={(e) => {
                  setIl(e.target.value);
                  setIlce("");
                  setMahalle("");
                }}
                className={selectCls}
              >
                <option value="">Tüm İller</option>
                {iller.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                aria-label="İlçe seçin"
                value={ilce}
                onChange={(e) => {
                  setIlce(e.target.value);
                  setMahalle("");
                }}
                className={selectCls}
              >
                <option value="">İlçe</option>
                {ilceler.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                aria-label="Mahalle seçin"
                value={mahalle}
                onChange={(e) => setMahalle(e.target.value)}
                disabled={!il && !ilce && mahalleler.length > 20}
                className={selectCls}
              >
                <option value="">Semt / Mahalle</option>
                {mahalleler.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Fiyat */}
          <div className="border-b border-slate-100 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Fiyat</span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-white">TL</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                placeholder="min TL"
                value={minFiyat}
                onChange={(e) => setMinFiyat(e.target.value)}
                className={inputCls}
              />
              <span className="text-xs text-slate-400">-</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="max TL"
                value={maxFiyat}
                onChange={(e) => setMaxFiyat(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* İmar Durumu */}
          <div className="border-b border-slate-100 p-3.5">
            <div className="mb-2 text-xs font-bold text-slate-900">İmar Durumu</div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
              {IMAR_FILTRELERI.map((item) => (
                <label
                  key={item.kod}
                  className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={imar.includes(item.kod)}
                    onChange={() => imarDegistir(item.kod)}
                    className="h-3.5 w-3.5 rounded border-slate-300 accent-blue-700"
                  />
                  <span>{item.ad}</span>
                </label>
              ))}
            </div>
          </div>

          {/* m² */}
          <div className="border-b border-slate-100 p-3.5">
            <div className="mb-2 text-xs font-bold text-slate-900">m²</div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                placeholder="min"
                value={minM2}
                onChange={(e) => setMinM2(e.target.value)}
                className={inputCls}
              />
              <span className="text-xs text-slate-400">-</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="max"
                value={maxM2}
                onChange={(e) => setMaxM2(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          {/* Ada / Parsel No */}
          <div className="p-3.5">
            <div className="mb-2 text-xs font-bold text-slate-900">Ada / Parsel No</div>
            <input
              type="text"
              placeholder="ör. 973/4 veya 34/14"
              value={adaParsel}
              onChange={(e) => setAdaParsel(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* Yapışkan (Sticky) Lacivert Ara Butonu */}
          <div className="sticky bottom-0 border-t border-slate-200 bg-white p-3 shadow-[0_-4px_10px_-4px_rgba(15,23,42,0.08)]">
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-700 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800"
            >
              Ara
            </button>
            {filtreAktif(filtre) && (
              <button
                type="button"
                onClick={sifirla}
                className="mt-2 w-full text-center text-[11px] font-semibold text-slate-500 hover:text-blue-700 hover:underline"
              >
                Filtreleri Temizle
              </button>
            )}
          </div>
        </form>
      </div>
    </aside>
  );
}
