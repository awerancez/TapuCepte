import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { headers } from "next/headers";
import { ilanBul, acik } from "@/lib/depo";
import { fiyatAnalizi } from "@/lib/fiyat";
import { parselSorgula, ParselSonucu, TkgmHata } from "@/lib/tkgm";
import { telefonGoster } from "@/lib/telefon";
import { uyduGorselUrl } from "@/lib/gorsel";
import { norm, titleTr } from "@/lib/metin";
import { OZELLIK_GRUPLARI } from "@/lib/ek";
import Header from "@/components/Header";
import ParselHarita from "@/components/ParselHarita";
import RiskAnaliz from "@/components/RiskAnaliz";
import Galeri from "@/components/Galeri";
import IlanYonetim from "@/components/IlanYonetim";
import SadeceGiris from "@/components/SadeceGiris";
import IlanEylemleri from "@/components/IlanEylemleri";
import Sekmeler from "@/components/Sekmeler";
import EmsalKarti from "@/components/EmsalKarti";
import Gorsel from "@/components/Gorsel";

const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";
const tarih = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }) : undefined;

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

/* ---------- Küçük sunum bileşenleri ---------- */

function Bilgi({ ad, deger, vurgu }: { ad: string; deger?: React.ReactNode; vurgu?: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
      <dt className="text-xs text-slate-500">{ad}</dt>
      <dd className={"mt-1 text-sm font-semibold break-words " + (vurgu ?? "text-slate-900")}>
        {bos(deger) ? <span className="font-normal text-slate-400">Belirtilmemiş</span> : deger}
      </dd>
    </div>
  );
}

function Grup({ baslik, children }: { baslik: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-slate-700">{baslik}</h3>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</dl>
    </div>
  );
}

const baslikSinifi = "text-lg font-semibold tracking-tight text-slate-900";

export default async function IlanDetay({ params }: { params: Promise<{ id: string }> }) {
  await connection();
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
    titleTr(ilan.il),
    `${titleTr(ilan.ilce)}'${bulunmaEki(ilan.ilce)}`,
    `${ilan.m2.toLocaleString("tr-TR")} m²`,
    "Satılık",
    imarKisa ? titleTr(imarKisa) : "",
    titleTr(ilan.nitelik),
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

  const firmaRozeti = ilan.firmaAdi ?? "İlan sahibi";
  const telYok = !ilan.telefon && !ilan.isTel;

  /* ---------- Sekme içerikleri ---------- */
  const detay = (
    <div>
      <h2 className={baslikSinifi}>İlan açıklaması</h2>
      {ilan.aciklama ? (
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{ilan.aciklama}</p>
      ) : (
        <p className="mt-3 text-sm text-slate-500">İlan sahibi açıklama eklememiş.</p>
      )}
    </div>
  );

  const secili = new Set(ilan.ozellikler ?? []);
  const ozellikler = (
    <div className="space-y-7">
      {OZELLIK_GRUPLARI.map((g) => (
        <div key={g.ad}>
          <h3 className="mb-3 text-sm font-semibold text-slate-700">{g.ad}</h3>
          <div className="flex flex-wrap gap-2">
            {g.ogeler.map((o) => {
              const isaretli = secili.has(o);
              return (
                <span
                  key={o}
                  className={
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 ring-inset " +
                    (isaretli
                      ? "bg-amber-50 font-semibold text-amber-900 ring-amber-200"
                      : "bg-slate-50 text-slate-400 ring-slate-100")
                  }
                >
                  <span aria-hidden="true">{isaretli ? "✓" : "–"}</span>
                  {o}
                  <span className="sr-only">{isaretli ? " (var)" : " (belirtilmemiş)"}</span>
                </span>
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
    <div className="space-y-10">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between pb-3">
            <h2 className={baslikSinifi}>Parsel konumu</h2>
            {parsel?.merkez && (
              <a
                href={`https://www.google.com/maps?q=${parsel.merkez.lat},${parsel.merkez.lon}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Google Haritalar&apos;da aç ↗
              </a>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl shadow-sm ring-1 ring-slate-100">
            <ParselHarita
              geometry={parsel?.geometry}
              mesaj={parselHata}
              yukseklik="h-[28rem]"
              sorgu={{ mahalleId: ilan.mahalleId, il: ilan.il, ilce: ilan.ilce, mahalle: ilan.mahalle, ada: ilan.ada, parsel: ilan.parsel }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-400">Kaynak: TKGM Parsel Sorgu. Bilgi amaçlıdır, resmi değildir.</p>
        </div>

        <div className="self-start rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <h2 className={baslikSinifi}>Resmi kadastro bilgisi</h2>
          {parsel ? (
            <>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <Bilgi ad="İl / İlçe" deger={`${parsel.ozellikler.il ?? ilan.il} / ${parsel.ozellikler.ilce ?? ilan.ilce}`} />
                <Bilgi ad="Mahalle" deger={parsel.ozellikler.mahalle ?? ilan.mahalle} />
                <Bilgi ad="Ada / Parsel" deger={`${ilan.ada} / ${ilan.parsel}`} />
                <Bilgi ad="Tapu alanı" deger={tkgmAlan ? tkgmAlan.toLocaleString("tr-TR") + " m²" : undefined} />
                <Bilgi ad="Nitelik" deger={parsel.ozellikler.nitelik ?? undefined} />
                <Bilgi ad="Pafta" deger={parsel.ozellikler.pafta ?? undefined} />
                <div className="col-span-2">
                  <Bilgi ad="Mevkii" deger={parsel.ozellikler.mevkii ?? undefined} />
                </div>
              </dl>
              {alanFarki !== null && Math.abs(alanFarki) > 5 && (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-200">
                  İlandaki alan ({ilan.m2} m²) tapu alanından %{Math.abs(Math.round(alanFarki))} farklı.
                </p>
              )}
            </>
          ) : (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-200">
              {parselHata}
            </p>
          )}
        </div>
      </div>

      <RiskAnaliz ilanId={ilan.id} />

      <div className="border-t border-slate-100 pt-8">
        <EmsalKarti a={a} />
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="print:hidden">
        <Header />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Konum yolu" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 print:hidden">
          {yol.map((y, k) => (
            <span key={y.ad + k} className="flex items-center gap-1.5">
              {k > 0 && <span aria-hidden="true" className="text-slate-300">›</span>}
              {k === yol.length - 1 ? (
                <span className="font-medium text-slate-700">{y.ad}</span>
              ) : (
                <Link href={y.href} className="transition hover:text-blue-700">{y.ad}</Link>
              )}
            </span>
          ))}
        </nav>

        {/* Başlık + paylaşım eylemleri */}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-xl font-bold leading-snug tracking-tight text-slate-900 sm:text-2xl">{baslik}</h1>
            <p className="mt-1 text-xs text-slate-500">
              {ilan.il} / {ilan.ilce} / {ilan.mahalle} · Ada {ilan.ada}, Parsel {ilan.parsel} · İlan no {ilan.ilanNo}
            </p>
          </div>
          <IlanEylemleri ilanId={ilan.id} baslik={baslik} />
        </div>

        {/* Zarif Kompakt Fiyat & Analiz Şeridi */}
        <section className="mt-5 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            {/* Sol: Rozetler ve Fiyat */}
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span
                  className={
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ring-1 ring-inset " +
                    (parsel
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-amber-50 text-amber-700 ring-amber-200")
                  }
                >
                  <span className={"h-1.5 w-1.5 rounded-full " + (parsel ? "bg-emerald-500" : "bg-amber-500")} />
                  {parsel ? "TKGM kaydı doğrulandı" : "TKGM'de doğrulanamadı"}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                  Satılık {ilan.nitelik}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold tracking-tight text-emerald-600 sm:text-3xl">
                  {tl(ilan.fiyat)}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  ({ilan.m2.toLocaleString("tr-TR")} m²)
                </span>
              </div>
            </div>

            {/* Sağ: Kompakt Metrik Kartları */}
            <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-2.5 sm:min-w-[140px]">
                <div className="text-[11px] font-medium text-slate-400">m² birim fiyatı</div>
                <div className="mt-0.5 text-base font-bold text-slate-900">{tl(a.ilanBirimFiyat)}</div>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-2.5 sm:min-w-[160px]">
                <div className="text-[11px] font-medium text-slate-400">Emsale göre sapma</div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span
                    className={
                      "text-base font-bold " +
                      (a.sapmaYuzde === null || !a.yeterliVeri
                        ? "text-slate-600"
                        : a.sapmaYuzde > 0
                          ? "text-rose-600"
                          : "text-emerald-600")
                    }
                  >
                    {a.sapmaYuzde === null ? "—" : (a.sapmaYuzde > 0 ? "+" : "") + a.sapmaYuzde + "%"}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {a.yeterliVeri ? a.yontemEtiketi : "Yetersiz emsal"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Galeri + künye | iletişim */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-100">
              <Galeri
                fotograflar={ilan.fotograflar ?? []}
                uyduUrl={uyduGorselUrl(parsel?.merkez ?? ilan.merkez ?? null)}
              />
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
              <h2 className={baslikSinifi}>İlan bilgileri</h2>
              <div className="mt-5 space-y-6">
                <Grup baslik="Temel bilgiler">
                  <Bilgi ad="İlan no" deger={ilan.ilanNo} vurgu="text-rose-600" />
                  <Bilgi ad="İlan tarihi" deger={tarih(ilan.eklenmeTarihi)} />
                  <Bilgi ad="Emlak tipi" deger={`Satılık ${ilan.nitelik}`} />
                  <Bilgi ad="İmar durumu" deger={ilan.imar} />
                  <Bilgi ad="Alan" deger={`${ilan.m2.toLocaleString("tr-TR")} m²`} />
                  <Bilgi ad="m² fiyatı" deger={tl(a.ilanBirimFiyat)} />
                </Grup>
                <Grup baslik="Tapu ve imar">
                  <Bilgi ad="Ada no" deger={ilan.ada} />
                  <Bilgi ad="Parsel no" deger={ilan.parsel} />
                  <Bilgi ad="Pafta no" deger={parsel?.ozellikler.pafta ?? undefined} />
                  <Bilgi ad="Kaks (emsal)" deger={ilan.kaks} />
                  <Bilgi ad="Gabari" deger={ilan.gabari} />
                  <Bilgi ad="Tapu durumu" deger={ilan.tapuDurumu} />
                </Grup>
                <Grup baslik="Satış koşulları">
                  <Bilgi ad="Krediye uygunluk" deger={ilan.krediUygun} />
                  <Bilgi ad="Kimden" deger={ilan.kimden} />
                  <Bilgi ad="Takas" deger={ilan.takas} />
                </Grup>
              </div>
            </section>
          </div>

          {/* Sağ: iletişim + sahip araçları */}
          <aside className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
            <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80">
              <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-center text-sm font-semibold tracking-tight text-slate-800">
                {firmaRozeti}
              </div>
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold text-white shadow-sm">
                    {(ilan.sahipAdi?.trim()[0] ?? "?").toLocaleUpperCase("tr")}
                  </div>
                  <div className="min-w-0">
                    <div className="break-words font-semibold text-slate-900">{ilan.sahipAdi || "Belirtilmemiş"}</div>
                    <div className="text-xs text-slate-500">{ilan.firmaAdi ? "Emlak danışmanı" : "İlan sahibi"}</div>
                    {ilan.yetkiBelgeNo && (
                      <div className="mt-0.5 text-xs text-slate-500">
                        Yetki belge no: <span className="font-semibold text-slate-700">{ilan.yetkiBelgeNo}</span>
                      </div>
                    )}
                  </div>
                </div>

                {telYok ? (
                  <p className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-100">
                    Bu ilana telefon numarası girilmemiş. İlan sahibi &quot;İlanı Düzenle&quot; ile ekleyebilir.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {ilan.isTel && (
                      <a
                        href={`tel:+${ilan.isTel}`}
                        className="block rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100"
                      >
                        <div className="text-[11px] text-slate-500">İş telefonu</div>
                        <div className="text-lg font-bold tracking-tight text-slate-900">{telefonGoster(ilan.isTel)}</div>
                      </a>
                    )}
                    {ilan.telefon && (
                      <a
                        href={`tel:+${ilan.telefon}`}
                        className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                      >
                        📞 {telefonGoster(ilan.telefon)}
                      </a>
                    )}
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 print:hidden"
                      >
                        WhatsApp ile mesaj gönder
                      </a>
                    )}
                  </div>
                )}
                <p className="mt-4 text-[11px] leading-relaxed text-slate-400">
                  İletişim bilgileri ilan sahibi tarafından girilmiştir.
                </p>
              </div>
            </section>

            {/* Yönetim araçları */}
            <SadeceGiris>
              <section className="rounded-2xl bg-slate-100/70 p-4 ring-1 ring-dashed ring-slate-300 print:hidden">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span aria-hidden="true">🔒</span> İlan sahibi araçları
                </div>
                <div className="flex flex-wrap gap-2">
                  <IlanYonetim ilan={acik(ilan)} boyut="detay" sonra="ana" />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                  Düzenleme ve kaldırma için yönetim şifresi gerekir.
                </p>
              </section>
            </SadeceGiris>
          </aside>
        </div>

        {/* Alt sekmeler */}
        <div className="mt-8">
          <Sekmeler
            sekmeler={[
              { kod: "detay", baslik: "İlan detayları", icerik: detay },
              { kod: "ozellikler", baslik: "Özellikler", icerik: ozellikler },
              { kod: "konum", baslik: "Konum ve bölge bilgisi", icerik: konum },
            ]}
          />
        </div>
      </div>
    </main>
  );
}
