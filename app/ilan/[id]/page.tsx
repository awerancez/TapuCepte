import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { headers } from "next/headers";
import { ilanBul, acik } from "@/lib/depo";
import { fiyatAnalizi } from "@/lib/fiyat";
import { parselSorgula, ParselSonucu, TkgmHata } from "@/lib/tkgm";
import { telefonGoster } from "@/lib/telefon";
import { uyduGorselUrl } from "@/lib/gorsel";
import { norm } from "@/lib/metin";
import { OZELLIK_GRUPLARI } from "@/lib/ek";
import Header from "@/components/Header";
import ParselHarita from "@/components/ParselHarita";
import RiskAnaliz from "@/components/RiskAnaliz";
import Galeri from "@/components/Galeri";
import IlanYonetim from "@/components/IlanYonetim";
import IlanEylemleri from "@/components/IlanEylemleri";
import Sekmeler from "@/components/Sekmeler";

const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";
const BUYUK = (s: string) => s.toLocaleUpperCase("tr");
const tarih = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }) : undefined;

// Çorlu -> "da", Tekirdağ -> "da", Kırklareli -> "de", Muğla -> "da", Konak -> "ta"
function bulunmaEki(ad: string): string {
  const k = ad.toLocaleLowerCase("tr").replace(/[^a-zçğıöşü]/g, "");
  let sonUnlu = "";
  for (let i = k.length - 1; i >= 0; i--) {
    if ("aeıioöuü".includes(k[i])) {
      sonUnlu = k[i];
      break;
    }
  }
  const kalin = sonUnlu !== "" && "aıou".includes(sonUnlu);
  const sert = k.length > 0 && "çfhkpsşt".includes(k[k.length - 1]);
  return (sert ? "t" : "d") + (kalin ? "a" : "e");
}

const bos = (d: unknown) => d === undefined || d === null || d === "";

function Tr({ ad, deger, vurgu }: { ad: string; deger?: React.ReactNode; vurgu?: string }) {
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 px-4 py-2 border-b last:border-0 text-sm">
      <dt className="font-bold text-slate-700">{ad}</dt>
      <dd className={"font-semibold " + (vurgu ?? "text-slate-900")}>
        {bos(deger) ? <span className="font-normal text-slate-400">Belirtilmemiş</span> : deger}
      </dd>
    </div>
  );
}

function Satir({ ad, deger }: { ad: string; deger: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b last:border-0 text-sm">
      <span className="text-slate-500">{ad}</span>
      <span className="font-semibold text-right">{deger}</span>
    </div>
  );
}

export default async function IlanDetay({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // sayfa her istekte taze çizilsin
  const { id } = await params;
  const ilan = await ilanBul(id);
  if (!ilan) notFound();

  const a = fiyatAnalizi(ilan);

  let parsel: ParselSonucu | null = null;
  let parselHata = "";
  try {
    parsel = await parselSorgula(
      ilan.mahalleId
        ? { mahalleId: ilan.mahalleId }
        : { il: ilan.il, ilce: ilan.ilce, mahalle: ilan.mahalle },
      ilan.ada,
      ilan.parsel
    );
  } catch (e) {
    parselHata = e instanceof TkgmHata ? e.message : "Parsel sorgulanamadı.";
  }

  const tkgmAlan = parsel?.ozellikler.alan ?? null;
  const alanFarki = tkgmAlan ? ((ilan.m2 - tkgmAlan) / tkgmAlan) * 100 : null;

  /* ---------- Başlık ve breadcrumb ---------- */
  const imarKisa = norm(ilan.imar).includes("bilinmiyor") ? "" : ilan.imar.replace(/\(.*?\)/g, "").trim();
  const baslik = [
    BUYUK(ilan.il),
    `${BUYUK(ilan.ilce)}'${BUYUK(bulunmaEki(ilan.ilce))}`,
    `${ilan.m2.toLocaleString("tr-TR")} M²`,
    "SATILIK",
    imarKisa ? BUYUK(imarKisa) : "",
    BUYUK(ilan.nitelik),
  ]
    .filter(Boolean)
    .join(" ");

  const link = (p: Record<string, string>) => "/?" + new URLSearchParams(p).toString();
  const yol: { ad: string; href: string }[] = [
    { ad: "Anasayfa", href: "/" },
    { ad: "Emlak", href: "/" },
    { ad: ilan.nitelik, href: link({ q: ilan.nitelik }) },
    { ad: "Satılık", href: "/" },
    { ad: ilan.il, href: link({ il: ilan.il }) },
    { ad: ilan.ilce, href: link({ il: ilan.il, ilce: ilan.ilce }) },
    { ad: ilan.mahalle, href: link({ il: ilan.il, ilce: ilan.ilce, mahalle: ilan.mahalle }) },
  ];

  /* ---------- WhatsApp mesajı ---------- */
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const proto = (h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")).split(",")[0].trim();
  const mesaj = `Merhaba, "${baslik}" ilanıyla ilgileniyorum.\nİlan No: ${ilan.ilanNo}\n${proto}://${host}/ilan/${ilan.id}`;
  const waUrl = ilan.telefon ? `https://wa.me/${ilan.telefon}?text=${encodeURIComponent(mesaj)}` : null;

  const firmaRozeti = ilan.firmaAdi ? BUYUK(ilan.firmaAdi) : "İLAN SAHİBİ";
  const telYok = !ilan.telefon && !ilan.isTel;

  /* ---------- Sekme içerikleri ---------- */
  const detay = (
    <div>
      <h2 className="font-extrabold text-slate-900 mb-3">İlan Açıklaması</h2>
      {ilan.aciklama ? (
        <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">{ilan.aciklama}</p>
      ) : (
        <p className="text-sm text-slate-500">İlan sahibi açıklama eklememiş.</p>
      )}
    </div>
  );

  const secili = new Set(ilan.ozellikler ?? []);
  const ozellikler = (
    <div className="space-y-6">
      {OZELLIK_GRUPLARI.map((g) => (
        <div key={g.ad}>
          <h3 className="font-extrabold text-sm text-slate-800 mb-2">{g.ad}</h3>
          <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {g.ogeler.map((o) => {
              const isaretli = secili.has(o);
              return (
                <div
                  key={o}
                  className={
                    "flex items-center gap-2 rounded-md border px-3 py-2 text-sm " +
                    (isaretli
                      ? "bg-yellow-100 border-yellow-300 text-slate-900 font-semibold"
                      : "bg-slate-100 border-slate-200 text-slate-400")
                  }
                >
                  <span aria-hidden="true">{isaretli ? "✓" : "–"}</span>
                  {o}
                  <span className="sr-only">{isaretli ? " (var)" : " (belirtilmemiş)"}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-slate-500">
        {secili.size === 0 ? "İlan sahibi özellik işaretlememiş. " : ""}Özellikler ilan sahibinin beyanıdır, doğrulanmamıştır.
      </p>
    </div>
  );

  const konum = (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between pb-3">
            <h2 className="font-extrabold">Parsel Konumu</h2>
            {parsel?.merkez && (
              <a
                href={`https://www.google.com/maps?q=${parsel.merkez.lat},${parsel.merkez.lon}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-blue-700"
              >
                Google Haritalar&apos;da aç ↗
              </a>
            )}
          </div>
          <ParselHarita geometry={parsel?.geometry} mesaj={parselHata} yukseklik="h-[28rem]" />
          <p className="text-xs text-slate-400 mt-2">Kaynak: TKGM Parsel Sorgu. Bilgi amaçlıdır, resmi değildir.</p>
        </div>

        <div className="rounded-lg border p-4 self-start">
          <h2 className="font-extrabold mb-2">Resmi Tapu / Kadastro Bilgisi</h2>
          {parsel ? (
            <>
              <Satir ad="İl / İlçe" deger={`${parsel.ozellikler.il ?? ilan.il} / ${parsel.ozellikler.ilce ?? ilan.ilce}`} />
              <Satir ad="Mahalle" deger={parsel.ozellikler.mahalle ?? ilan.mahalle} />
              <Satir ad="Ada / Parsel" deger={`${ilan.ada} / ${ilan.parsel}`} />
              <Satir ad="Tapu alanı" deger={tkgmAlan ? tkgmAlan.toLocaleString("tr-TR") + " m²" : "—"} />
              <Satir ad="Nitelik" deger={parsel.ozellikler.nitelik ?? "—"} />
              <Satir ad="Mevkii" deger={parsel.ozellikler.mevkii ?? "—"} />
              <Satir ad="Pafta" deger={parsel.ozellikler.pafta ?? "—"} />
              {alanFarki !== null && Math.abs(alanFarki) > 5 && (
                <p className="mt-3 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-2">
                  İlandaki alan ({ilan.m2} m²) tapu alanından %{Math.abs(Math.round(alanFarki))} farklı.
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-amber-800 bg-amber-50 rounded-lg p-3">{parselHata}</p>
          )}
        </div>
      </div>

      <RiskAnaliz ilanId={ilan.id} />

      <div>
        <h2 className="font-extrabold mb-3">Bölge Emsal Değerlemesi</h2>
        {a.emsalSayisi === 0 ? (
          <p className="text-slate-500 text-sm">Bu mahallede benzer emsal verisi yok.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-[10px] font-bold text-slate-400">MEDYAN M²</div>
                <div className="font-extrabold">{tl(a.medyanBirimFiyat!)}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-[10px] font-bold text-slate-400">ORTALAMA M²</div>
                <div className="font-extrabold">{tl(a.ortalamaBirimFiyat!)}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-[10px] font-bold text-slate-400">EMSAL SAYISI</div>
                <div className="font-extrabold">{a.emsalSayisi}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-[10px] font-bold text-slate-400">İLANIN SAPMASI</div>
                <div className={"font-extrabold " + ((a.sapmaYuzde ?? 0) > 0 ? "text-red-600" : "text-emerald-600")}>
                  {a.sapmaYuzde === null ? "—" : (a.sapmaYuzde > 0 ? "+" : "") + a.sapmaYuzde + "%"}
                </div>
              </div>
            </div>
            {!a.yeterliVeri && (
              <p className="mb-3 text-xs bg-amber-50 text-amber-800 rounded-lg p-2">Emsal sayısı az, sonuçlar güvenilir değil.</p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400 text-xs">
                    <th className="py-1">Tarih</th><th>m²</th><th>Fiyat</th><th>m² birim</th>
                  </tr>
                </thead>
                <tbody>
                  {a.emsaller.map((e) => (
                    <tr key={e.id} className="border-t">
                      <td className="py-1">{e.tarih}</td>
                      <td>{e.m2}</td>
                      <td>{tl(e.fiyat)}</td>
                      <td>{tl(e.birimFiyat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="text-xs text-slate-400 mt-3">
          Emsal verileri şu an test amaçlı örnek veridir. Yatırım veya hukuki tavsiye değildir.
        </p>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="print:hidden">
        <Header />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        {/* Breadcrumb */}
        <nav aria-label="Konum yolu" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 print:hidden">
          {yol.map((y, k) => (
            <span key={y.ad + k} className="flex items-center gap-1.5">
              {k > 0 && <span aria-hidden="true">›</span>}
              {k === yol.length - 1 ? (
                <span className="font-bold text-slate-700">{y.ad}</span>
              ) : (
                <Link href={y.href} className="hover:text-blue-700 hover:underline">{y.ad}</Link>
              )}
            </span>
          ))}
        </nav>

        {/* Başlık + eylemler */}
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-xl md:text-2xl font-extrabold leading-snug text-slate-900 max-w-4xl">{baslik}</h1>
          <IlanEylemleri ilanId={ilan.id} baslik={baslik} />
        </div>
        <div className="mt-2 flex flex-wrap gap-2 print:hidden">
          <IlanYonetim ilan={acik(ilan)} boyut="detay" sonra="ana" />
        </div>

        {/* Ana alan: galeri | künye | danışman */}
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)] items-start">
          {/* SOL: galeri */}
          <section className="bg-white border rounded-lg p-3">
            <Galeri
              fotograflar={ilan.fotograflar ?? []}
              uyduUrl={uyduGorselUrl(parsel?.merkez ?? ilan.merkez ?? null)}
            />
          </section>

          {/* ORTA: künye */}
          <section className="bg-white border rounded-lg overflow-hidden">
            <div className="p-4 border-b">
              <div className="text-3xl font-extrabold text-blue-700">{tl(ilan.fiyat)}</div>
              <div className="text-sm font-semibold text-slate-500 mt-1">{tl(a.ilanBirimFiyat)}/m²</div>
              <div className="flex flex-wrap gap-2 mt-3 text-[11px] font-bold">
                <span className={"px-2 py-1 rounded " + (parsel ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800")}>
                  {parsel ? "TKGM kaydı bulundu" : "TKGM'de doğrulanamadı"}
                </span>
                {a.sapmaYuzde !== null && a.yeterliVeri && (
                  <span className={"px-2 py-1 rounded " + (a.sapmaYuzde > 0 ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800")}>
                    Emsale göre {a.sapmaYuzde > 0 ? "+" : ""}{a.sapmaYuzde}%
                  </span>
                )}
              </div>
            </div>
            <dl>
              <Tr ad="İlan No" deger={ilan.ilanNo} vurgu="text-red-600" />
              <Tr ad="İlan Tarihi" deger={tarih(ilan.eklenmeTarihi)} />
              <Tr ad="Emlak Tipi" deger={`Satılık ${ilan.nitelik}`} />
              <Tr ad="İmar Durumu" deger={ilan.imar} />
              <Tr ad="m²" deger={ilan.m2.toLocaleString("tr-TR")} />
              <Tr ad="m² Fiyatı" deger={tl(a.ilanBirimFiyat)} />
              <Tr ad="Ada No" deger={ilan.ada} />
              <Tr ad="Parsel No" deger={ilan.parsel} />
              <Tr ad="Pafta No" deger={parsel?.ozellikler.pafta ?? undefined} />
              <Tr ad="Kaks (Emsal)" deger={ilan.kaks} />
              <Tr ad="Gabari" deger={ilan.gabari} />
              <Tr ad="Krediye Uygunluk" deger={ilan.krediUygun} />
              <Tr ad="Tapu Durumu" deger={ilan.tapuDurumu} />
              <Tr ad="Kimden" deger={ilan.kimden} />
              <Tr ad="Takas" deger={ilan.takas} />
            </dl>
          </section>

          {/* SAĞ: danışman / iletişim */}
          <aside className="bg-white border rounded-lg overflow-hidden">
            <div className="bg-slate-900 text-white text-center font-extrabold tracking-wide py-3 px-3 text-sm">
              {firmaRozeti}
            </div>
            <div className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 shrink-0 rounded-full bg-slate-200 text-slate-700 font-extrabold flex items-center justify-center text-lg">
                  {(ilan.sahipAdi?.trim()[0] ?? "?").toLocaleUpperCase("tr")}
                </div>
                <div className="min-w-0">
                  <div className="font-bold break-words">{ilan.sahipAdi || "Belirtilmemiş"}</div>
                  <div className="text-xs text-slate-500">{ilan.firmaAdi ? "Emlak Danışmanı" : "İlan Sahibi"}</div>
                  {ilan.yetkiBelgeNo && (
                    <div className="text-xs text-slate-500 mt-0.5">Yetki Belge No: <b>{ilan.yetkiBelgeNo}</b></div>
                  )}
                </div>
              </div>

              {telYok ? (
                <p className="mt-4 text-sm bg-slate-50 border rounded-lg p-3 text-slate-600">
                  Bu ilana telefon numarası girilmemiş. İlan sahibi &quot;İlanı Düzenle&quot; ile ekleyebilir.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {ilan.isTel && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400">İŞ TEL</div>
                      <a href={`tel:+${ilan.isTel}`} className="text-2xl font-extrabold text-blue-700 hover:underline">
                        {telefonGoster(ilan.isTel)}
                      </a>
                    </div>
                  )}
                  {ilan.telefon && (
                    <div>
                      <div className="text-[11px] font-bold text-slate-400">CEP TEL</div>
                      <a href={`tel:+${ilan.telefon}`} className="text-2xl font-extrabold text-blue-700 hover:underline">
                        {telefonGoster(ilan.telefon)}
                      </a>
                    </div>
                  )}
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-2 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg print:hidden"
                    >
                      WhatsApp / Mesaj Gönder
                    </a>
                  )}
                </div>
              )}
              <p className="text-[11px] text-slate-400 mt-4">İletişim bilgileri ilan sahibi tarafından girilmiştir.</p>
            </div>
          </aside>
        </div>

        {/* Alt sekmeler */}
        <div className="mt-6">
          <Sekmeler
            sekmeler={[
              { kod: "detay", baslik: "İlan Detayları", icerik: detay },
              { kod: "ozellikler", baslik: "Özellikler", icerik: ozellikler },
              { kod: "konum", baslik: "Konum ve Bölge Bilgisi (CBS / AI)", icerik: konum },
            ]}
          />
        </div>
      </div>
    </main>
  );
}
