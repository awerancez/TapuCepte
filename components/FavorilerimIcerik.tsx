"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import IlanKarti from "@/components/IlanKarti";
import FavoriIkon from "@/components/FavoriIkon";
import { useFavoriler } from "@/lib/favoriler";
import { useOturum } from "@/lib/oturum";
import type { KartIlani } from "@/lib/tipler";

function Iskelet() {
  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((k) => (
        <div key={k} className="animate-pulse overflow-hidden rounded-2xl border bg-white">
          <div className="h-40 bg-slate-200" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 rounded bg-slate-200" />
            <div className="h-4 w-4/5 rounded bg-slate-200" />
            <div className="h-6 w-1/2 rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FavorilerimIcerik() {
  const { idler, hazir, kaldirCoklu, degistir } = useFavoriler();
  const { kullanici } = useOturum();
  const [yuklu, setYuklu] = useState<KartIlani[]>([]);
  const [denendi, setDenendi] = useState<string[]>([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState("");
  const [tekrar, setTekrar] = useState(0);

  // Henüz sorgulanmamış favori kimlikleri
  const eksik = useMemo(() => idler.filter((id) => !denendi.includes(id)), [idler, denendi]);

  useEffect(() => {
    if (!hazir || eksik.length === 0) return;
    let iptal = false;
    setYukleniyor(true);
    setHata("");
    fetch("/api/favoriler", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idler: eksik }),
    })
      .then(async (r) => {
        const d = (await r.json().catch(() => null)) as { ilanlar?: KartIlani[] } | null;
        if (!r.ok || !d || !Array.isArray(d.ilanlar)) throw new Error("hata");
        return d.ilanlar;
      })
      .then((gelen) => {
        if (iptal) return;
        setYuklu((p) => [...p.filter((x) => !gelen.some((y) => y.id === x.id)), ...gelen]);
        setDenendi((p) => [...p, ...eksik]);
      })
      .catch(() => {
        if (!iptal) setHata("Favori ilanlar yüklenemedi. Lütfen tekrar deneyin.");
      })
      .finally(() => {
        if (!iptal) setYukleniyor(false);
      });
    return () => {
      iptal = true;
    };
  }, [hazir, eksik, tekrar]);

  const sirali = idler.map((id) => yuklu.find((i) => i.id === id)).filter((i): i is KartIlani => !!i);
  const yoklar = idler.filter((id) => denendi.includes(id) && !yuklu.some((i) => i.id === id));

  if (!hazir) return <Iskelet />;

  if (idler.length === 0) {
    return (
      <div className="mx-auto mt-6 max-w-lg rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-100 sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 text-rose-400 ring-1 ring-rose-100">
          <FavoriIkon dolu={false} className="h-8 w-8" />
        </div>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">Henüz favori ilanın yok</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Beğendiğin ilanların kartındaki kalp simgesine dokun; ilanlar burada toplansın ve kolayca karşılaştırabil.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 hover:shadow-md"
        >
          İlanlara göz at
        </Link>
        {!kullanici && (
          <p className="mt-5 text-xs text-slate-400">
            Misafir olarak ekledikleriniz giriş yapınca hesabınıza aktarılır.
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Favorilerim ({idler.length})</h1>
        {!kullanici && (
          <p className="text-xs text-slate-500">Misafir listesi · giriş yapınca hesabınıza aktarılır.</p>
        )}
      </div>

      {hata && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
          <span>{hata}</span>
          <button type="button" onClick={() => setTekrar((n) => n + 1)} className="shrink-0 font-semibold underline underline-offset-2">
            Tekrar dene
          </button>
        </div>
      )}

      {yoklar.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
          <span>{yoklar.length} favori ilan artık yayında değil.</span>
          <button type="button" onClick={() => kaldirCoklu(yoklar)} className="font-semibold underline underline-offset-2">
            Temizle
          </button>
        </div>
      )}

      {yukleniyor && sirali.length === 0 ? (
        <Iskelet />
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sirali.map((i) => (
            <div key={i.id} className="flex flex-col gap-2">
              <IlanKarti ilan={i} />
              <button
                type="button"
                onClick={() => degistir(i.id)}
                className="flex items-center justify-center gap-2 rounded-xl bg-white py-2 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <FavoriIkon dolu className="h-4 w-4 text-rose-500" /> Favorilerden çıkar
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
