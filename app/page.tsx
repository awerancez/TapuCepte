import Link from "next/link";
import { connection } from "next/server";
import { tumIlanlar, acik } from "@/lib/depo";
import { filtreOku, filtrele, filtreEtiketleri, filtreAktif } from "@/lib/filtre";
import Header from "@/components/Header";
import YanFiltre from "@/components/YanFiltre";
import IlanKarti from "@/components/IlanKarti";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const filtre = filtreOku(await searchParams);
  const hepsi = await tumIlanlar();
  const ilanlar = filtrele(hepsi, filtre);
  const aktif = filtreAktif(filtre);
  const etiketler = filtreEtiketleri(filtre);

  const ilanKonumlari = hepsi.map((i) => ({
    il: i.il,
    ilce: i.ilce,
    mahalle: i.mahalle,
  }));

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <Header filtre={filtre} />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start">
        <YanFiltre
          key={JSON.stringify(filtre)}
          filtre={filtre}
          ilanKonumlari={ilanKonumlari}
          toplamSayi={hepsi.length}
        />

        <section className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900">
              {aktif ? `Arama Sonuçları (${ilanlar.length})` : `Aktif İlanlar (${ilanlar.length})`}
            </h1>
          </div>

          {aktif && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {etiketler.map((e) => (
                <span
                  key={e}
                  className="rounded-full border bg-white px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  {e}
                </span>
              ))}
              <Link href="/" className="ml-1 text-xs font-bold text-blue-700 underline">
                Filtreleri temizle
              </Link>
            </div>
          )}

          {ilanlar.length === 0 ? (
            <div className="mt-6 rounded-2xl border bg-white p-8 text-center text-slate-600">
              <p className="font-bold">{aktif ? "Aramanıza uygun ilan bulunamadı." : "Henüz ilan yok."}</p>
              <p className="mt-1 text-sm">
                {aktif
                  ? "Bütçe veya alan aralığını genişletmeyi ya da konumu kaldırmayı deneyin."
                  : 'Sağ üstten "+ Ücretsiz İlan Ver" ile ilk ilanı ekleyin.'}
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {ilanlar.map((i) => {
                const acikIlan = acik(i);
                return <IlanKarti key={i.id} ilan={acikIlan} yonetim={acikIlan} />;
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}