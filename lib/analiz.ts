import type { GenisIlan } from "@/lib/tipler";
import { fiyatAnalizi, type FiyatAnalizi } from "@/lib/fiyat";
import type { Degerleme } from "@/lib/degerleme";
import { tumIlanlar } from "@/lib/depo";
import { parselSorgula, TkgmHata, type Ozellikler } from "@/lib/tkgm";
import { norm } from "@/lib/metin";

export type Seviye = "düşük" | "orta" | "yüksek" | "belirsiz";
export type Metrik = { ad: string; deger: string };
export type Bulgu = {
  kategori: string;
  seviye: Seviye;
  baslik: string;
  aciklama: string;
  metrikler: Metrik[];
  kaynak: string;
};
export type Adim = { oncelik: "öncelikli" | "önerilir"; baslik: string; kurum: string; neden: string };
export type Gosterge = {
  istenenFiyat: number;
  istenenBirim: number;
  gostergeDeger: number | null;
  aralikMin: number | null;
  aralikMax: number | null;
  fark: number | null;
  sapmaYuzde: number | null;
  yontem: string;
  guvenilir: boolean;
  kademeNotu?: string;
  sapmaEtiketi?: string;
};
export type RiskSonucu = {
  genelSeviye: Seviye;
  ozet: string;
  gosterge: Gosterge;
  bulgular: Bulgu[];
  adimlar: Adim[];
  kapsam: { degerlendirilen: number; toplam: number; bekleyen: number };
  yontem: "kural" | "yapay-zeka";
  uyari?: string;
};

const KAT_FIYAT = "Fiyat ve emsal";
const KAT_EMSAL = "Emsal güvenilirliği";
const KAT_TAPU = "Tapu kaydı ve alan";
const KAT_NITELIK = "Nitelik ve imar uyumu";
const KAT_BUTUN = "İlan bilgi bütünlüğü";

const sayi1 = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";
const tlm2 = (n: number) => tl(n) + "/m²";

function ayFarki(tarih: string): number | null {
  const m = /^(\d{4})-(\d{2})$/.exec(tarih);
  if (!m) return null;
  const s = new Date();
  return Math.max(0, (s.getFullYear() - Number(m[1])) * 12 + (s.getMonth() + 1 - Number(m[2])));
}

/* ---------- TKGM kaydı (hata verirse analiz durmaz) ---------- */

type ParselDurum = { oz: Ozellikler | null; kod: "OK" | "PARSEL" | "SERVIS"; mesaj: string };

async function tkgmOku(ilan: GenisIlan): Promise<ParselDurum> {
  const sorgu = parselSorgula(
    ilan.mahalleId ? { mahalleId: ilan.mahalleId } : { il: ilan.il, ilce: ilan.ilce, mahalle: ilan.mahalle },
    ilan.ada,
    ilan.parsel
  );
  sorgu.catch(() => undefined); // zaman aşımından sonra gelen hata yutulsun
  let zaman: ReturnType<typeof setTimeout> | undefined;
  const sure = new Promise<never>((_, red) => {
    zaman = setTimeout(() => red(new TkgmHata("SERVIS", "TKGM yanıt vermedi (zaman aşımı).")), 15000);
  });
  try {
    const p = await Promise.race([sorgu, sure]);
    return { oz: p.ozellikler, kod: "OK", mesaj: "" };
  } catch (e) {
    if (e instanceof TkgmHata) {
      if (e.kod !== "PARSEL" && ilan.dogrulandi && ilan.tkgmAlan) {
        const kayitli: Ozellikler = {
          alan: ilan.tkgmAlan, nitelik: ilan.tkgmNitelik ?? null,
          mevkii: null, pafta: null, il: null, ilce: null, mahalle: null,
        };
        return { oz: kayitli, kod: "OK", mesaj: "" };
      }
      return { oz: null, kod: e.kod === "PARSEL" ? "PARSEL" : "SERVIS", mesaj: e.message };
    }
    return { oz: null, kod: "SERVIS", mesaj: "TKGM sorgulanamadı." };
  } finally {
    clearTimeout(zaman);
  }
}

/* ---------- 1) Fiyat ve gösterge değer ---------- */

function kademeliFiyatBulgusu(ilan: GenisIlan, d: Degerleme): { bulgu: Bulgu; gosterge: Gosterge } {
  const mutlak = sayi1(Math.abs(d.sapmaYuzde));
  const ust = d.sapmaYuzde >= 0;
  // Uygun -> düşük, Yüksek ve olağandışı düşük -> orta, Çok yüksek -> yüksek
  let seviye: Seviye = d.sinif === "uygun" ? "düşük" : d.sinif === "cokyuksek" ? "yüksek" : "orta";
  // Az ya da geniş kapsamlı emsalle "yüksek" iddiasında bulunmayız
  if (d.guven === "düşük" && seviye === "yüksek") seviye = "orta";

  const baslik = `İstenen m² fiyatı bölge ortalamasının %${mutlak} ${ust ? "üzerinde" : "altında"} (${d.sapmaEtiketi})`;
  let aciklama =
    `${d.kademeNotu}. İstenen m² fiyatı ${tl(d.ilanBirim)}, bölge ortalaması ${tl(d.ortalama)} (${d.benzerler.length} ilan). ` +
    `Ortalamaya göre gösterge değer ${tl(d.gostergeDeger)}; istenen fiyat bu değerden ${tl(Math.abs(d.fark))} ${d.fark >= 0 ? "yüksek" : "düşük"}. ` +
    "Karşılaştırma, platformdaki benzer ilanların istenen fiyatlarına dayanır; gerçekleşmiş satış fiyatı değildir.";
  if (d.guven === "düşük") aciklama += " Emsal sayısı ya da kapsamı sınırlı olduğundan sonuç yol göstericidir.";
  if (d.sinif === "cokdusuk") aciklama += " Aşırı düşük fiyat; hisseli tapu, kısıt ya da tapu sorunu ihtimaline karşı araştırın.";
  if (d.sapmaYuzde > 100) aciklama += " Fark olağandışı büyük: fiyat veya m² girişinde hata (ör. fazladan sıfır) olabilir, ilan sahibiyle teyit edin.";

  const bulgu: Bulgu = {
    kategori: KAT_FIYAT,
    seviye,
    baslik,
    aciklama,
    metrikler: [
      { ad: "İstenen m² fiyatı", deger: tlm2(d.ilanBirim) },
      { ad: "Bölge ortalaması (m²)", deger: tlm2(d.ortalama) },
      { ad: "Emsal aralığı (m²)", deger: `${d.min.toLocaleString("tr-TR")} – ${d.max.toLocaleString("tr-TR")} TL` },
      { ad: "Gösterge değer", deger: tl(d.gostergeDeger) },
    ],
    kaynak: `Benzer ilanlar: ${d.kademeKisa} · imar: ${d.imarEtiketi}`,
  };
  const gosterge: Gosterge = {
    istenenFiyat: ilan.fiyat,
    istenenBirim: d.ilanBirim,
    gostergeDeger: d.gostergeDeger,
    aralikMin: Math.round(d.min * ilan.m2),
    aralikMax: Math.round(d.max * ilan.m2),
    fark: d.fark,
    sapmaYuzde: d.sapmaYuzde,
    yontem: `Benzer ilanlar (${d.kademeKisa})`,
    guvenilir: true,
    kademeNotu: d.kademeNotu,
    sapmaEtiketi: d.sapmaEtiketi,
  };
  return { bulgu, gosterge };
}

function kademeliEmsalBulgusu(d: Degerleme): Bulgu {
  const n = d.benzerler.length;
  const seviye: Seviye = d.guven === "yüksek" ? "düşük" : "orta";
  const baslik =
    d.kademe === "mahalle"
      ? `Aynı mahalleden ${n} benzer ilan`
      : d.kademe === "ilce"
        ? `İlçe genelinden ${n} benzer ilan`
        : `İl genelinden ${n} benzer ilan`;
  const notlar: string[] = [d.kademeNotu + "."];
  if (d.kademe !== "mahalle") {
    notlar.push("Mahallede yeterli benzer ilan olmadığından kapsam genişletildi; bölgeler arası fiyat farkı sonucu etkileyebilir.");
  }
  notlar.push("Fiyatlar gerçekleşmiş satış değil, ilanlardaki istenen fiyatlardır.");
  if (n < 5) notlar.push("Emsal sayısı az olduğundan sonuç tek bir ilandan etkilenebilir.");
  if (d.elenen.length) notlar.push(`${d.elenen.length} ilan aykırı değer olarak elendi.`);
  return {
    kategori: KAT_EMSAL,
    seviye,
    baslik,
    aciklama: notlar.join(" "),
    metrikler: [
      { ad: "Yöntem", deger: `Benzer ilanlar (${d.kademeKisa})` },
      { ad: "Temiz emsal", deger: `${n} (ham ${d.hamSayisi}, elenen ${d.elenen.length})` },
      { ad: "İmar filtresi", deger: d.imarEtiketi },
      { ad: "Güven", deger: d.guven },
    ],
    kaynak: "Platformdaki benzer ilanlar",
  };
}

function fiyatBulgusu(ilan: GenisIlan, f: FiyatAnalizi): { bulgu: Bulgu; gosterge: Gosterge } {
  if (f.degerleme) return kademeliFiyatBulgusu(ilan, f.degerleme);
  const med = f.medyanBirimFiyat;
  const gostergeDeger = med ? Math.round(med * ilan.m2) : null;

  let birimMin: number | null = null;
  let birimMax: number | null = null;
  if (f.yontem === "bolgesel" && f.bant) {
    birimMin = f.bant.min;
    birimMax = f.bant.max;
  } else if (f.emsaller.length) {
    const b = f.emsaller.map((e) => e.birimFiyat);
    birimMin = Math.min(...b);
    birimMax = Math.max(...b);
  }
  const aralikMin = birimMin !== null ? Math.round(birimMin * ilan.m2) : null;
  const aralikMax = birimMax !== null ? Math.round(birimMax * ilan.m2) : null;
  const fark = gostergeDeger !== null ? ilan.fiyat - gostergeDeger : null;
  const sapma = f.sapmaYuzde;
  const guvenilir = f.yeterliVeri && sapma !== null;

  let seviye: Seviye = "belirsiz";
  let baslik = "";
  let aciklama = "";

  if (guvenilir && sapma !== null && med && gostergeDeger !== null && fark !== null) {
    const mutlak = sayi1(Math.abs(sapma));
    const disinda = birimMin !== null && birimMax !== null && (f.ilanBirimFiyat < birimMin || f.ilanBirimFiyat > birimMax);
    const aralikNotu =
      birimMin !== null && birimMax !== null
        ? disinda
          ? " İstenen m² fiyatı emsal aralığının dışında."
          : " İstenen m² fiyatı emsal aralığının içinde."
        : "";
    if (sapma > 20) {
      seviye = "yüksek";
      baslik = `İstenen fiyat emsal gösterge değerinin %${mutlak} üzerinde`;
    } else if (sapma > 10) {
      seviye = "orta";
      baslik = `İstenen fiyat emsal gösterge değerinin %${mutlak} üzerinde`;
    } else if (sapma < -25) {
      seviye = "orta";
      baslik = `İstenen fiyat emsal gösterge değerinin %${mutlak} altında`;
    } else {
      seviye = "düşük";
      baslik = "İstenen fiyat emsal değerleriyle uyumlu";
    }
    aciklama =
      `İstenen m² fiyatı ${tl(f.ilanBirimFiyat)}, emsal medyanı ${tl(med)}. Medyana göre gösterge değer ${tl(gostergeDeger)}; ` +
      `istenen fiyat bu değerden ${tl(Math.abs(fark))} ${fark >= 0 ? "yüksek" : "düşük"}.` +
      aralikNotu;
    if (sapma > 100) {
      aciklama += " Fark olağandışı büyük: fiyat veya m² girişinde hata (ör. fazladan sıfır) olabilir, ilan sahibiyle teyit edin.";
    }
    if (sapma < -25) {
      aciklama += " Aşırı düşük fiyat; hisseli tapu, kısıt ya da tapu sorunu ihtimaline karşı araştırın.";
    }
  } else if (f.yontem === "bolgesel" && f.bant) {
    baslik = "Fiyat için güvenilir emsal yok";
    const konum = f.ilanBirimFiyat < f.bant.min ? "altında" : f.ilanBirimFiyat > f.bant.max ? "üzerinde" : "içinde";
    aciklama =
      `Doğrudan satış emsali yok; yalnızca bölgesel tahmin bandı var (${f.bant.min.toLocaleString("tr-TR")}–${f.bant.max.toLocaleString("tr-TR")} TL/m²` +
      `${f.bant.ornek ? ", demo değeri" : ""}). İstenen m² fiyatı (${tl(f.ilanBirimFiyat)}) bu bandın ${konum}. Tahmin band satış emsali yerine geçmez.`;
  } else if (f.emsalSayisi > 0) {
    baslik = "Fiyat için yeterli emsal yok";
    aciklama = `Yalnızca ${f.emsalSayisi} temiz emsal var; en az 3 emsal olmadan fiyat sonucu güvenilir değildir.`;
  } else {
    baslik = "Fiyat için emsal verisi yok";
    aciklama = "Bu bölge ve nitelik için emsal ya da bölgesel bant verisi bulunmuyor.";
  }

  const bulgu: Bulgu = {
    kategori: KAT_FIYAT,
    seviye,
    baslik,
    aciklama,
    metrikler: [
      { ad: "İstenen m² fiyatı", deger: tlm2(f.ilanBirimFiyat) },
      { ad: f.yontem === "bolgesel" ? "Bölgesel tahmin (m²)" : "Emsal medyanı (m²)", deger: med ? tlm2(med) : "—" },
      {
        ad: "Emsal aralığı (m²)",
        deger: birimMin !== null && birimMax !== null ? `${birimMin.toLocaleString("tr-TR")} – ${birimMax.toLocaleString("tr-TR")} TL` : "—",
      },
      { ad: "Gösterge değer", deger: gostergeDeger !== null ? tl(gostergeDeger) : "—" },
    ],
    kaynak: `Emsal yöntemi: ${f.yontemEtiketi} (test verisi)`,
  };

  return {
    bulgu,
    gosterge: {
      istenenFiyat: ilan.fiyat,
      istenenBirim: f.ilanBirimFiyat,
      gostergeDeger,
      aralikMin,
      aralikMax,
      fark,
      sapmaYuzde: sapma,
      yontem: f.yontemEtiketi,
      guvenilir: Boolean(guvenilir),
    },
  };
}

/* ---------- 2) Emsal güvenilirliği ---------- */

function emsalBulgusu(f: FiyatAnalizi): Bulgu {
  if (f.degerleme) return kademeliEmsalBulgusu(f.degerleme);
  const esle: Record<FiyatAnalizi["guven"], Seviye> = { yüksek: "düşük", orta: "orta", düşük: "orta", yok: "belirsiz" };
  const seviye: Seviye = f.yontem === "bolgesel" ? "belirsiz" : esle[f.guven];

  const baslik =
    f.yontem === "mahalle"
      ? `Aynı mahalleden ${f.emsalSayisi} temiz emsal`
      : f.yontem === "ilce"
        ? `İlçe genelinden ${f.emsalSayisi} temiz emsal`
        : f.yontem === "bolgesel"
          ? "Satış emsali yok, bölgesel tahmin kullanıldı"
          : "Emsal verisi yok";

  const notlar: string[] = [];
  if (f.yontem === "ilce") notlar.push("Mahallede yeterli emsal olmadığından ilçe geneli kullanıldı; mahalleler arası fiyat farkı sonucu etkileyebilir.");
  if (f.yontem === "bolgesel") notlar.push("Değer bölgesel tahmin bandına dayanıyor ve satış emsali yerine geçmez.");
  if (f.yontem === "mahalle" && f.emsalSayisi < 5) notlar.push("Emsal sayısı az olduğundan sonuç tek bir satıştan etkilenebilir.");
  if (f.elenenSayisi > 0) notlar.push(`${f.elenenSayisi} emsal aykırı değer olarak elendi.`);

  const tarihler = f.emsaller.map((e) => e.tarih).sort();
  const enYeni = tarihler.length ? tarihler[tarihler.length - 1] : null;
  const yas = enYeni ? ayFarki(enYeni) : null;
  if (yas !== null && yas > 6) notlar.push(`En yeni emsal ${yas} ay önce; güncel piyasadan sapabilir.`);
  if (!notlar.length) notlar.push("Emsal sayısı ve güncelliği yeterli görünüyor.");

  return {
    kategori: KAT_EMSAL,
    seviye,
    baslik,
    aciklama: notlar.join(" "),
    metrikler: [
      { ad: "Yöntem", deger: f.yontemEtiketi },
      { ad: "Temiz emsal", deger: `${f.emsalSayisi} (ham ${f.hamEmsalSayisi}, elenen ${f.elenenSayisi})` },
      { ad: "En yeni emsal", deger: enYeni ? (yas !== null ? `${enYeni} (${yas} ay önce)` : enYeni) : "—" },
      { ad: "Güven", deger: f.guven },
    ],
    kaynak: "Emsal veritabanı (test verisi)",
  };
}

/* ---------- 3) Tapu kaydı ve alan ---------- */

function tapuBulgusu(ilan: GenisIlan, d: ParselDurum): Bulgu {
  const kaynak = "TKGM Parsel Sorgu";
  const konum = `${ilan.ada}/${ilan.parsel}`;

  if (d.kod === "PARSEL") {
    return {
      kategori: KAT_TAPU,
      seviye: "yüksek",
      baslik: "Ada/parsel TKGM'de bulunamadı",
      aciklama:
        `Ada ${ilan.ada}, parsel ${ilan.parsel} (${ilan.mahalle}) TKGM parsel sorgusunda bulunamadı. Numaralar yanlış olabilir ya da parsel ` +
        "güncelleme çalışması nedeniyle sorgudan gizlenmiş olabilir. Satıcıdan tapu senedi örneği isteyin.",
      metrikler: [
        { ad: "İlandaki ada/parsel", deger: konum },
        { ad: "TKGM kaydı", deger: "Bulunamadı" },
      ],
      kaynak,
    };
  }
  if (!d.oz) {
    return {
      kategori: KAT_TAPU,
      seviye: "belirsiz",
      baslik: "Tapu alanı doğrulanamadı",
      aciklama: `TKGM kaydı alınamadığı için ilandaki alan (${ilan.m2.toLocaleString("tr-TR")} m²) doğrulanamadı. ${d.mesaj}`.trim(),
      metrikler: [
        { ad: "İlandaki alan", deger: `${ilan.m2.toLocaleString("tr-TR")} m²` },
        { ad: "TKGM kaydı", deger: "Alınamadı" },
      ],
      kaynak,
    };
  }
  const alan = d.oz.alan;
  if (!alan) {
    return {
      kategori: KAT_TAPU,
      seviye: "belirsiz",
      baslik: "TKGM kaydında alan bilgisi yok",
      aciklama: "Parsel TKGM'de bulundu ancak alan bilgisi dönmedi; alan tapu senedinden teyit edilmeli.",
      metrikler: [
        { ad: "İlandaki alan", deger: `${ilan.m2.toLocaleString("tr-TR")} m²` },
        { ad: "Pafta", deger: d.oz.pafta ?? "—" },
      ],
      kaynak,
    };
  }

  const farkY = (Math.abs(ilan.m2 - alan) / alan) * 100;
  let seviye: Seviye = "düşük";
  let baslik = "Tapu alanı ilanla uyumlu";
  let aciklama = `İlandaki alan ${ilan.m2.toLocaleString("tr-TR")} m², TKGM tapu alanı ${alan.toLocaleString("tr-TR")} m².`;
  if (farkY > 15) {
    seviye = "yüksek";
    baslik = `İlan alanı tapu alanından %${sayi1(farkY)} farklı`;
    aciklama += " Fark büyük: yanlış giriş, hisse payı ya da farklı bir parsel söz konusu olabilir.";
  } else if (farkY > 5) {
    seviye = "orta";
    baslik = `İlan alanı tapu alanından %${sayi1(farkY)} farklı`;
    aciklama += " Fark belirgin; satıcıdan açıklama isteyin.";
  } else if (farkY > 1) {
    aciklama += " Küçük fark yuvarlama ya da ölçüm kaynaklı olabilir.";
  }

  return {
    kategori: KAT_TAPU,
    seviye,
    baslik,
    aciklama,
    metrikler: [
      { ad: "İlandaki alan", deger: `${ilan.m2.toLocaleString("tr-TR")} m²` },
      { ad: "Tapu alanı (TKGM)", deger: `${alan.toLocaleString("tr-TR")} m²` },
      { ad: "Fark", deger: `%${sayi1(farkY)}` },
      { ad: "Pafta", deger: d.oz.pafta ?? "—" },
    ],
    kaynak,
  };
}

/* ---------- 4) Nitelik ve imar uyumu ---------- */

const TARIM_NITELIKLERI = ["tarla", "bag", "bahce", "zeytinlik", "fidanlik", "sebzelik", "tarim"];
type NitelikDurumu = { bulgu: Bulgu; uyusmazlik: boolean; orman: boolean };

function nitelikBulgusu(ilan: GenisIlan, d: ParselDurum): NitelikDurumu {
  const kaynak = "TKGM Parsel Sorgu + ilan beyanı";
  const tapuNit = d.oz?.nitelik ?? null;
  const tn = tapuNit ? norm(tapuNit) : "";
  const bn = norm(ilan.nitelik);
  const im = norm(ilan.imar);
  const imarsiz = im.includes("imarsiz");
  const imarli = !imarsiz && !im.includes("bilinmiyor") && im.length > 0;
  const tarimTapu = TARIM_NITELIKLERI.some((k) => tn.includes(k));
  const orman = tn.includes("orman") || tn.includes("mera");

  const metrikler: Metrik[] = [
    { ad: "İlan niteliği", deger: ilan.nitelik },
    { ad: "Tapu niteliği (TKGM)", deger: tapuNit ?? "—" },
    { ad: "İmar beyanı", deger: ilan.imar },
    { ad: "Mevkii", deger: d.oz?.mevkii ?? "—" },
  ];
  const yap = (seviye: Seviye, baslik: string, aciklama: string, uyusmazlik = false): NitelikDurumu => ({
    bulgu: { kategori: KAT_NITELIK, seviye, baslik, aciklama, metrikler, kaynak },
    uyusmazlik,
    orman,
  });

  if (!d.oz || !tn) {
    return yap(
      "belirsiz",
      "Tapu niteliği doğrulanamadı",
      `Tapudaki nitelik alınamadığı için ilan beyanı (${ilan.nitelik}, ${ilan.imar}) doğrulanamadı. Beyan, belediyeden alınacak imar durumu belgesiyle teyit edilmeli.`
    );
  }
  if (orman) {
    return yap(
      "yüksek",
      `Tapu niteliği «${tapuNit}»`,
      "Orman ve mera vasfındaki parsellerde kullanım ve devir kısıtları olabilir. İlgili kurumdan mutlaka teyit edin.",
      true
    );
  }
  if (imarli && tarimTapu) {
    return yap(
      "yüksek",
      "Tapuda tarım vasfı görünen parsel imarlı ilan edilmiş",
      `İlanda «${ilan.imar}» beyan edilmiş, ancak tapu niteliği «${tapuNit}». İmar planı doğrulanmadan değer biçilmemeli; tarla vasıflı parsellerin imarlı gibi satılması sık görülen bir risktir.`,
      true
    );
  }
  const nitelikUyumlu = bn === "diger" || tn.includes(bn) || bn.includes(tn);
  if (!nitelikUyumlu) {
    return yap(
      "orta",
      "İlan niteliği tapu kaydıyla uyuşmuyor",
      `İlanda «${ilan.nitelik}», tapuda «${tapuNit}» görünüyor. Nitelik değişikliği tapuya geç işlenmiş olabilir; satıcıdan açıklama ve imar durumu belgesi isteyin.`,
      true
    );
  }
  if (imarsiz && tarimTapu) {
    return yap(
      "orta",
      "Tarım vasfında, imarsız parsel",
      "Tapu niteliği ile imar beyanı tutarlı. Ancak tarım vasıflı arazilerde yapılaşma ve amaç dışı kullanım izne tabidir; kullanım amacınızı ilgili mevzuata göre belediye ve Tarım İl/İlçe Müdürlüğü'nden doğrulayın."
    );
  }
  if (imarsiz && !tarimTapu) {
    return yap(
      "orta",
      "İmarsız beyan ile tapu niteliği tutarsız olabilir",
      `İlan imarsız olarak beyan edilmiş, tapu niteliği ise «${tapuNit}». Parselin imar durumu belgesiyle netleştirilmesi gerekir.`,
      true
    );
  }
  if (imarli) {
    return yap(
      "düşük",
      "Nitelik beyanı tapu kaydıyla çelişmiyor",
      `İlan niteliği ve tapu niteliği («${tapuNit}») uyumlu. İmar durumu ilan sahibinin beyanıdır, imar durumu belgesiyle teyit edilmelidir.`
    );
  }
  return yap(
    "belirsiz",
    "İmar durumu beyan edilmemiş",
    `İlan niteliği tapu niteliğiyle («${tapuNit}») uyumlu, fakat imar durumu bilinmiyor. İmar durumu belgesi alınmalı.`
  );
}

/* ---------- 5) İlan bilgi bütünlüğü (genel seviyeyi etkilemez) ---------- */

function butunlukBulgusu(ilan: GenisIlan, d: ParselDurum): Bulgu {
  const kalemler: [string, boolean][] = [
    ["TKGM doğrulaması", d.oz !== null],
    ["Fotoğraf", (ilan.fotograflar?.length ?? 0) > 0],
    ["Açıklama", Boolean(ilan.aciklama)],
    ["İletişim telefonu", Boolean(ilan.telefon || ilan.isTel)],
    ["Tapu durumu", Boolean(ilan.tapuDurumu)],
    ["Kaks / gabari", Boolean(ilan.kaks || ilan.gabari)],
    ["Krediye uygunluk", Boolean(ilan.krediUygun)],
    ["Kimden", Boolean(ilan.kimden)],
  ];
  const dolu = kalemler.filter(([, v]) => v).length;
  const eksik = kalemler.filter(([, v]) => !v).map(([k]) => k);
  return {
    kategori: KAT_BUTUN,
    seviye: dolu >= 6 ? "düşük" : "orta",
    baslik: `${kalemler.length} bilgi kaleminin ${dolu}'i dolu`,
    aciklama: eksik.length
      ? `Eksik: ${eksik.join(", ")}. Eksik bilgi değerlendirmeyi zorlaştırır; satıcıdan talep edin.`
      : "Tüm temel ilan bilgileri girilmiş.",
    metrikler: [{ ad: "Doldurulan", deger: `${dolu}/${kalemler.length}` }],
    kaynak: "İlan kaydı",
  };
}

/* ---------- Doğrulama yol haritası ---------- */

function adimlariUret(
  ilan: GenisIlan,
  f: FiyatAnalizi,
  fiyat: Bulgu,
  tapu: Bulgu,
  nitelik: NitelikDurumu,
  d: ParselDurum
): Adim[] {
  const liste: Adim[] = [];
  const hisseli = norm(ilan.tapuDurumu ?? "").includes("hisse");

  liste.push({
    oncelik: "öncelikli",
    baslik: "Güncel tapu kaydı ve takyidat bilgisi",
    kurum: "Tapu ve Kadastro Müdürlüğü ya da satıcıdan güncel tapu kaydı",
    neden:
      "İpotek, haciz, şerh ve irtifak kayıtları bu platformda sorgulanmıyor." +
      (hisseli ? " Tapu «Hisseli» olarak belirtilmiş: diğer hissedarların durumu ve satış koşulları ayrıca netleştirilmeli." : ""),
  });

  const imarNedeni = (() => {
    const im = norm(ilan.imar);
    if (im.includes("imarsiz")) return "İlan imarsız tarım arazisi olarak beyan edilmiş; yapılaşma koşulları ve amaç dışı kullanım izni durumu netleştirilmeli.";
    if (im.includes("bilinmiyor")) return "İmar durumu beyan edilmemiş; belge alınmadan değerlendirme yapılamaz.";
    return `İlanda «${ilan.imar}» beyan edilmiş; plan notları, yapılaşma koşulları ve parselin plan içindeki durumu belgeyle teyit edilmeli.`;
  })();
  liste.push({
    oncelik: "öncelikli",
    baslik: "İmar durumu belgesi",
    kurum: "Belediye imar ve şehircilik müdürlüğü",
    neden: imarNedeni + (nitelik.uyusmazlik ? " İlan ile tapu niteliği arasında uyuşmazlık var, bu adım özellikle önemli." : ""),
  });

  if (tapu.seviye === "orta" || tapu.seviye === "yüksek") {
    liste.push({
      oncelik: "öncelikli",
      baslik: tapu.seviye === "yüksek" && d.kod === "PARSEL" ? "Tapu senedi örneği ve ada/parsel teyidi" : "Alan farkının açıklanması",
      kurum: "Satıcı ve Tapu ve Kadastro Müdürlüğü",
      neden: tapu.baslik + ". " + (d.kod === "PARSEL" ? "Numaraların doğruluğu tapu senediyle teyit edilmeli." : "Satıcıdan açıklama ve tapu senedi örneği isteyin."),
    });
  }

  liste.push({
    oncelik: nitelik.orman ? "öncelikli" : "önerilir",
    baslik: "Orman, mera, SİT ve plan kısıtları",
    kurum: "Belediye ve ilgili il/ilçe müdürlükleri (Tarım ve Orman, Kültür ve Turizm)",
    neden: "Orman, mera, SİT/koruma alanı, kamulaştırma ve yol/plan kararları bu platformda sorgulanmıyor.",
  });

  if (fiyat.seviye === "orta" || fiyat.seviye === "yüksek" || fiyat.seviye === "belirsiz") {
    liste.push({
      oncelik: "önerilir",
      baslik: "Bağımsız değerleme raporu",
      kurum: "SPK lisanslı değerleme kuruluşu",
      neden:
        fiyat.seviye === "belirsiz"
          ? "Yeterli emsal olmadığından fiyat güvenilir değerlendirilemedi; resmî rapor pazarlık ve finansman için dayanak olur."
          : f.sapmaYuzde !== null
            ? `İstenen fiyat emsal gösterge değerinden %${sayi1(Math.abs(f.sapmaYuzde))} ${f.sapmaYuzde > 0 ? "yüksek" : "düşük"}; resmî rapor pazarlık ve finansman için dayanak olur.`
            : "Resmî rapor pazarlık ve finansman için dayanak olur.",
    });
  }

  liste.push({
    oncelik: "önerilir",
    baslik: "Satıcının malik olduğunun teyidi",
    kurum: "Tapu kaydı ve kimlik kontrolü",
    neden: "Satıcının tapudaki malik (ya da yetkili vekil) olduğu, işlem öncesinde teyit edilmeli.",
  });

  liste.push({
    oncelik: "önerilir",
    baslik: "Yerinde inceleme",
    kurum: "Saha ziyareti (gerekirse lisanslı harita mühendisi)",
    neden: "Parselin sınırları, yola cephesi ve erişimi uydu görüntüsü yerine sahada teyit edilmeli.",
  });

  return [...liste.filter((a) => a.oncelik === "öncelikli"), ...liste.filter((a) => a.oncelik === "önerilir")];
}

/* ---------- Genel sonuç ---------- */

async function kuralTabanli(ilan: GenisIlan): Promise<RiskSonucu> {
  const f = fiyatAnalizi(ilan, await tumIlanlar().catch(() => []));
  const d = await tkgmOku(ilan);

  const { bulgu: fiyat, gosterge } = fiyatBulgusu(ilan, f);
  const emsal = emsalBulgusu(f);
  const tapu = tapuBulgusu(ilan, d);
  const nit = nitelikBulgusu(ilan, d);
  const butun = butunlukBulgusu(ilan, d);
  const bulgular = [fiyat, emsal, tapu, nit.bulgu, butun];
  const cekirdek = bulgular.filter((b) => b.kategori !== KAT_BUTUN);

  let genel: Seviye = "belirsiz";
  if (cekirdek.some((b) => b.seviye === "yüksek")) genel = "yüksek";
  else if (cekirdek.some((b) => b.seviye === "orta")) genel = "orta";
  else if (cekirdek.some((b) => b.seviye === "düşük")) genel = "düşük";

  const adimlar = adimlariUret(ilan, f, fiyat, tapu, nit, d);
  const oncelikli = adimlar.filter((a) => a.oncelik === "öncelikli").length;

  const onemli = [...cekirdek]
    .filter((b) => b.kategori !== KAT_EMSAL && (b.seviye === "yüksek" || b.seviye === "orta"))
    .sort((a, b) => (a.seviye === "yüksek" ? 0 : 1) - (b.seviye === "yüksek" ? 0 : 1))
    .map((b) => b.baslik);
  const ozet =
    (onemli.length ? onemli.join(". ") + "." : "Mevcut veriyle belirgin bir uyuşmazlık saptanmadı.") +
    ` ${oncelikli} öncelikli doğrulama adımı bekliyor.`;

  return {
    genelSeviye: genel,
    ozet,
    gosterge,
    bulgular,
    adimlar,
    kapsam: {
      degerlendirilen: cekirdek.filter((b) => b.seviye !== "belirsiz").length,
      toplam: cekirdek.length,
      bekleyen: adimlar.length,
    },
    yontem: "kural",
  };
}

/* ---------- Claude: sadece özet paragrafını yazar (isteğe bağlı) ---------- */

const SISTEM_OZET = `Sen bir gayrimenkul ön değerlendirme asistanısın. Sana kod tarafından hesaplanmış bulgular verilecek.
Bunları alıcı için en fazla 4 cümlelik, sade ve profesyonel bir Türkçe özete çevir.
KURALLAR:
- Yalnızca verilen bilgi ve rakamları kullan. Yeni rakam, emsal, imar ya da hukuki bilgi ekleme.
- Önem sırasına göre yaz: önce en riskli bulgu.
- Yatırım tavsiyesi verme; "al" ya da "alma" deme.
- Madde işareti, başlık veya markdown kullanma; düz paragraf yaz.`;

async function claudeOzet(s: RiskSonucu, apiKey: string): Promise<string> {
  const girdi = {
    genelSeviye: s.genelSeviye,
    gosterge: s.gosterge,
    bulgular: s.bulgular.map((b) => ({ kategori: b.kategori, seviye: b.seviye, baslik: b.baslik, aciklama: b.aciklama })),
    oncelikliAdimlar: s.adimlar.filter((a) => a.oncelik === "öncelikli").map((a) => a.baslik),
  };
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: "claude-sonnet-5-5",
      max_tokens: 500,
      system: SISTEM_OZET,
      messages: [{ role: "user", content: "BULGULAR:\n" + JSON.stringify(girdi, null, 2) }],
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = (await res.json()) as { content?: { type: string; text?: string }[] };
  const metin = (j.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim();
  if (metin.length < 40 || metin.length > 900) throw new Error("Beklenmeyen çıktı");
  return metin;
}

function nedenYaz(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) return "zaman aşımı";
  if (m.includes("401") || m.includes("403")) return "API anahtarı geçersiz";
  if (m.includes("429")) return "istek limiti aşıldı";
  if (m.includes("400") || m.includes("402")) return "kredi yetersiz ya da istek reddedildi";
  if (m.includes("HTTP 5") || m.includes("529")) return "servis geçici olarak yanıt vermiyor";
  return "beklenmeyen yanıt";
}

/* ---------- Dışarı açılan fonksiyon: hiçbir durumda hata fırlatmaz ---------- */

export async function riskAnalizi(ilan: GenisIlan): Promise<RiskSonucu> {
  const kural = await kuralTabanli(ilan);
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return kural;

  try {
    return { ...kural, ozet: await claudeOzet(kural, key), yontem: "yapay-zeka" };
  } catch (e) {
    console.error("[analiz] Claude özeti alınamadı:", e instanceof Error ? e.message : e);
    return { ...kural, uyari: `Yapay zeka özeti alınamadı (${nedenYaz(e)}). Kural tabanlı özet gösteriliyor.` };
  }
}
