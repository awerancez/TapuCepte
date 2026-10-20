import Link from "next/link";
import { connection } from "next/server";
import { tumIlanlar, acik } from "@/lib/depo";
import { filtreOku, filtrele, filtreEtiketleri, filtreAktif } from "@/lib/filtre";
import { uyduGorselUrl } from "@/lib/gorsel";
import Header from "@/components/Header";
import IlanYonetim from "@/components/IlanYonetim";
import Gorsel from "@/components/Gorsel";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection(); // sayfa her istekte taze çizilsin
  const filtre = filtreOku(await searchParams);
  const hepsi = await tumIlanlar();
  const ilanlar = filtrele(hepsi, filtre);
  const aktif = filtreAktif(filtre);
  const etiketler = filtreEtiketleri(filtre);

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <Header filtre={filtre} />

      <section className="max-w-6xl mx-auto p-6">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {aktif ? `Arama Sonuçları (${ilanlar.length})` : `Aktif İlanlar (${ilanlar.length})`}
        </h1>

        {aktif && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {etiketler.map((e) => (
              <span key={e} className="bg-white border text-xs font-semibold text-slate-700 px-3 py-1 rounded-full">{e}</span>
            ))}
            <Link href="/" className="text-xs font-bold text-emerald-700 underline ml-1">Filtreleri temizle</Link>
          </div>
        )}

        {ilanlar.length === 0 ? (
          <div className="mt-6 bg-white border rounded-2xl p-8 text-center text-slate-600">
            <p className="font-bold">{aktif ? "Aramanıza uygun ilan bulunamadı." : "Henüz ilan yok."}</p>
            <p className="text-sm mt-1">
              {aktif
                ? "Bütçe veya alan aralığını genişletmeyi ya da konumu kaldırmayı deneyin."
                : "Sağ üstten \"+ Ücretsiz İlan Ver\" ile ilk ilanı ekleyin."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mt-6">
            {ilanlar.map((i) => (
              <div
                key={i.id}
                className="flex flex-col bg-white text-slate-900 rounded-2xl border shadow-sm overflow-hidden hover:shadow-md transition"
              >
                <Link href={`/ilan/${i.id}`} className="block flex-1">
                  <div className="relative h-40 overflow-hidden">
                    <Gorsel
                      src={i.fotograflar?.[0] ?? uyduGorselUrl(i.merkez)}
                      alt={`${i.mahalle} ${i.nitelik}`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <span className="absolute bottom-3 left-3 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">{i.m2} m²</span>
                    {i.dogrulandi === false && (
                      <span className="absolute bottom-3 right-3 bg-amber-400 text-amber-950 text-xs font-bold px-2 py-1 rounded-lg">Doğrulanmadı</span>
                    )}
                    {(i.fotograflar?.length ?? 0) > 1 && (
                      <span className="absolute top-3 right-3 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-lg">
                        📷 {i.fotograflar!.length}
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="text-xs font-semibold text-slate-400">{i.il} / {i.ilce} / {i.mahalle}</div>
                    <div className="font-bold text-slate-900 mt-1">
                      {i.mahalle} Mahallesinde {i.m2} m² {i.imar} {i.nitelik}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Ada/Parsel: {i.ada}/{i.parsel} · İlan No: {i.ilanNo}</div>
                    <div className="flex justify-between items-end mt-4 pt-3 border-t">
                      <div>
                        <div className="text-[10px] font-bold text-slate-400">M² BİRİM</div>
                        <div className="font-bold text-slate-900">{Math.round(i.fiyat / i.m2).toLocaleString("tr-TR")} TL</div>
                      </div>
                      <div className="text-xl font-extrabold text-emerald-600">{i.fiyat.toLocaleString("tr-TR")} TL</div>
                    </div>
                  </div>
                </Link>
                <div className="flex flex-wrap gap-2 px-4 py-3 border-t bg-slate-50">
                  <IlanYonetim ilan={acik(i)} boyut="kart" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
