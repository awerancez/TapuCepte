import { emsaller, Emsal } from "@/data/emsaller";
import { BOLGE_BANTLARI, AYLIK_TREND, VARSAYILAN_AYLIK_TREND, type BolgeBandi } from "@/data/bolgeVerisi";
import { norm } from "@/lib/metin";

export const MIN_EMSAL = 3;
export const SAPMA_ESIGI = 0.45; // medyandan ±%45

export type Yontem = "mahalle" | "ilce" | "bolgesel" | "yok";
export type Guven = "yüksek" | "orta" | "düşük" | "yok";

export type EmsalKaydi = Emsal & { birimFiyat: number; duzeltilmis: number };
export type ElenenEmsal = { kayit: EmsalKaydi; sebep: string };

export type EmsalSorgusu = {
  il: string;
  ilce: string;
  mahalle: string;
  nitelik: string;
  m2?: number;
  imar?: string;
  tapuDurumu?: string;
  kaks?: string;
  ozellikler?: string[];
};

export type EmsalSonucu = {
  yontem: Yontem;
  yontemEtiketi: string;
  guven: Guven;
  hamSayisi: number;
  temiz: EmsalKaydi[];
  elenen: ElenenEmsal[];
  medyan: number | null; // TL/m² (hedef parsele kalibre edilmiş)
  ortalama: number | null; // TL/m²
  bant: BolgeBandi | null;
  serefiyeKatsayisi: number;
  uyarilar: string[];
};

const ETIKET: Record<Yontem, string> = {
  mahalle: "Mahalle Emsal Analizi",
  ilce: "İlçe Emsal Analizi",
  bolgesel: "Bölgesel + AHP Kalibrasyonu",
  yok: "Veri yok",
};

/* ---------- İstatistik yardımcıları ---------- */

function kantil(sirali: number[], p: number): number {
  if (!sirali.length) return NaN;
  const poz = (sirali.length - 1) * p;
  const alt = Math.floor(poz);
  const ust = Math.ceil(poz);
  return sirali[alt] + (sirali[ust] - sirali[alt]) * (poz - alt);
}

const medyanHesapla = (sayilar: number[]) => kantil([...sayilar].sort((a, b) => a - b), 0.5);

/* ---------- AHP Tabanlı Şerefiye ve İmar Katsayısı ---------- */

function serefiyeHesapla(q: EmsalSorgusu): { katsayi: number; notlar: string[] } {
  let k = 1.0;
  const notlar: string[] = [];

  const imar = norm(q.imar ?? "");
  const nitelik = norm(q.nitelik ?? "");

  // İmar - Nitelik uyumu ve emsal çarpanı
  if (imar.includes("ticari")) {
    k *= 1.25;
    notlar.push("Ticari imar (+%25)");
  } else if (imar.includes("konut") && nitelik.includes("tarla")) {
    // Tarla vasfında ama konut imarlı/gelişme alanında ise değer artışı
    k *= 1.35;
    notlar.push("Konut imar potansiyeli (+%35)");
  } else if (imar.includes("plansiz") || imar.includes("bilinmiyor")) {
    k *= 0.92;
  }

  // Tapu durumu düzeltmesi
  const tapu = norm(q.tapuDurumu ?? "");
  if (tapu.includes("hisseli")) {
    k *= 0.82;
    notlar.push("Hisseli tapu (-%18)");
  } else if (tapu.includes("mustakil") || tapu.includes("müstakil")) {
    k *= 1.04;
  }

  // KAKS (İnşaat emsali) yoğunluk düzeltmesi
  if (q.kaks) {
    const sayisalKaks = parseFloat(q.kaks.replace(",", "."));
    if (!isNaN(sayisalKaks) && sayisalKaks > 0) {
      if (sayisalKaks >= 1.5) {
        k *= 1.2;
        notlar.push(`Yüksek KAKS ${sayisalKaks} (+%20)`);
      } else if (sayisalKaks >= 0.8) {
        k *= 1.1;
        notlar.push(`Orta-Yüksek KAKS ${sayisalKaks} (+%10)`);
      }
    }
  }

  // Altyapı ve Konum Özellikleri (AHP ağırlıkları)
  const oz = (q.ozellikler ?? []).map(norm);
  if (oz.some((o) => o.includes("yol") || o.includes("cephe"))) {
    k *= 1.12;
    notlar.push("Yola cepheli (+%12)");
  }
  if (oz.some((o) => o.includes("elektrik") || o.includes("su") || o.includes("altyapi") || o.includes("dogalgaz"))) {
    k *= 1.07;
    notlar.push("Altyapı mevcut (+%7)");
  }
  if (oz.some((o) => o.includes("kose") || o.includes("köşe"))) {
    k *= 1.06;
    notlar.push("Köşe parsel (+%6)");
  }

  return { katsayi: Math.round(k * 1000) / 1000, notlar };
}

/* ---------- Trend & Ölçek Ekonomisi Düzeltmesi ---------- */

function aySayisi(tarih: string, simdi: Date): number {
  const m = /^(\d{4})-(\d{2})$/.exec(tarih);
  if (!m) return 0;
  const fark = (simdi.getFullYear() - Number(m[1])) * 12 + (simdi.getMonth() + 1 - Number(m[2]));
  return Math.max(0, Math.min(24, fark));
}

function trendOrani(il: string, ilce: string): number {
  const t = AYLIK_TREND[`${norm(il)}/${norm(ilce)}`] ?? VARSAYILAN_AYLIK_TREND;
  return Math.max(-0.05, Math.min(0.05, t));
}

function kayitla(e: Emsal, trend: number, simdi: Date, hedefM2?: number): EmsalKaydi {
  const birim = e.fiyat / e.m2;
  const trendliBirim = birim * Math.pow(1 + trend, aySayisi(e.tarih, simdi));

  // Ölçek ekonomisi düzeltmesi: parsel büyüdükçe m² birim fiyatı logaritmik düşer
  let olcekCarpani = 1;
  if (hedefM2 && hedefM2 > 0 && e.m2 > 0) {
    const oran = e.m2 / hedefM2;
    // Aşırı uçları sınırlamak için [0.55, 1.65] aralığında tutuyoruz
    olcekCarpani = Math.max(0.55, Math.min(1.65, Math.pow(oran, 0.16)));
  }

  return {
    ...e,
    birimFiyat: birim,
    duzeltilmis: trendliBirim * olcekCarpani,
  };
}

/* ---------- Aykırı değer temizleme ---------- */

function temizle(liste: EmsalKaydi[]): { temiz: EmsalKaydi[]; elenen: ElenenEmsal[] } {
  let temiz = [...liste];
  const elenen: ElenenEmsal[] = [];
  if (temiz.length < MIN_EMSAL) return { temiz, elenen };

  if (temiz.length >= 4) {
    const s = temiz.map((k) => k.duzeltilmis).sort((a, b) => a - b);
    const q1 = kantil(s, 0.25);
    const q3 = kantil(s, 0.75);
    const iqr = q3 - q1;
    const alt = q1 - 1.5 * iqr;
    const ust = q3 + 1.5 * iqr;
    const gecen: EmsalKaydi[] = [];
    for (const k of temiz) {
      if (k.duzeltilmis < alt || k.duzeltilmis > ust) {
        elenen.push({
          kayit: k,
          sebep: `IQR sınırı dışında (izinli: ${Math.round(alt).toLocaleString("tr-TR")} - ${Math.round(ust).toLocaleString("tr-TR")} TL/m²)`,
        });
      } else gecen.push(k);
    }
    temiz = gecen;
  }

  if (temiz.length >= MIN_EMSAL) {
    const med = medyanHesapla(temiz.map((k) => k.duzeltilmis));
    const gecen: EmsalKaydi[] = [];
    for (const k of temiz) {
      const sapma = Math.abs(k.duzeltilmis - med) / med;
      if (sapma > SAPMA_ESIGI) {
        elenen.push({ kayit: k, sebep: `Medyandan %${Math.round(sapma * 100)} sapma (sınır %${Math.round(SAPMA_ESIGI * 100)})` });
      } else gecen.push(k);
    }
    temiz = gecen;
  }
  return { temiz, elenen };
}

/* ---------- Sonuç üretimi ---------- */

type Parca = {
  yontem: Yontem;
  guven: Guven;
  ham: number;
  temiz: EmsalKaydi[];
  elenen: ElenenEmsal[];
  uyarilar: string[];
  serefiye: { katsayi: number; notlar: string[] };
  bant?: BolgeBandi | null;
};

function sonucYap(p: Parca): EmsalSonucu {
  const degerler = p.temiz.map((k) => k.duzeltilmis);
  let medyan: number | null = degerler.length
    ? Math.round(medyanHesapla(degerler) * p.serefiye.katsayi)
    : null;
  let ortalama: number | null = degerler.length
    ? Math.round((degerler.reduce((a, b) => a + b, 0) / degerler.length) * p.serefiye.katsayi)
    : null;

  if (p.yontem === "bolgesel" && p.bant) {
    medyan = Math.round(p.bant.merkez * p.serefiye.katsayi);
    ortalama = null;
  }

  const tumUyarilar = [...p.uyarilar];
  if (p.serefiye.notlar.length > 0) {
    tumUyarilar.push(`Şerefiye düzeltmeleri uygulandı: ${p.serefiye.notlar.join(", ")}.`);
  }

  return {
    yontem: p.yontem,
    yontemEtiketi: ETIKET[p.yontem],
    guven: p.guven,
    hamSayisi: p.ham,
    temiz: p.temiz,
    elenen: p.elenen,
    medyan,
    ortalama,
    bant: p.bant ?? null,
    serefiyeKatsayisi: p.serefiye.katsayi,
    uyarilar: tumUyarilar,
  };
}

export function emsalBul(q: EmsalSorgusu, simdi: Date = new Date()): EmsalSonucu {
  const nIl = norm(q.il);
  const nIlce = norm(q.ilce);
  const nMah = norm(q.mahalle);
  const nNit = norm(q.nitelik);
  const trend = trendOrani(q.il, q.ilce);
  const serefiye = serefiyeHesapla(q);

  const uyarilar: string[] = [];
  if (trend !== 0) {
    uyarilar.push(`Emsal fiyatları aylık %${(trend * 100).toFixed(1)} trend katsayısıyla bugüne taşındı.`);
  }
  if (q.m2) {
    uyarilar.push(`Emsaller ${q.m2.toLocaleString("tr-TR")} m² ölçek ekonomisi katsayısıyla normalize edildi.`);
  }

  const ilceKayitlari = emsaller.filter(
    (e) => e.m2 > 0 && e.fiyat > 0 && norm(e.il) === nIl && norm(e.ilce) === nIlce && norm(e.nitelik) === nNit
  );
  const mahalleHam = ilceKayitlari
    .filter((e) => norm(e.mahalle) === nMah)
    .map((e) => kayitla(e, trend, simdi, q.m2));
  const m = temizle(mahalleHam);

  // Öncelik 1: Aynı mahalle
  if (m.temiz.length >= MIN_EMSAL) {
    return sonucYap({
      yontem: "mahalle",
      guven: m.temiz.length >= 5 ? "yüksek" : "orta",
      ham: mahalleHam.length,
      temiz: m.temiz,
      elenen: m.elenen,
      serefiye,
      uyarilar,
    });
  }

  // Öncelik 2: İlçe geneli
  const ilceHam = ilceKayitlari.map((e) => kayitla(e, trend, simdi, q.m2));
  const c = temizle(ilceHam);
  if (c.temiz.length >= MIN_EMSAL) {
    const mahSayisi = new Set(c.temiz.map((k) => norm(k.mahalle))).size;
    return sonucYap({
      yontem: "ilce",
      guven: c.temiz.length >= 5 ? "orta" : "düşük",
      ham: ilceHam.length,
      temiz: c.temiz,
      elenen: c.elenen,
      serefiye,
      uyarilar: [
        ...uyarilar,
        `Aynı mahallede ${m.temiz.length} emsal bulunduğu için ilçe genelindeki ${mahSayisi} mahalleden emsal kalibre edildi.`,
      ],
    });
  }

  // Öncelik 3: Bölgesel tahmin bandı
  const bant = BOLGE_BANTLARI.find((b) => norm(b.il) === nIl && norm(b.ilce) === nIlce && norm(b.nitelik) === nNit);
  if (bant) {
    return sonucYap({
      yontem: "bolgesel",
      guven: "orta",
      ham: ilceHam.length,
      temiz: c.temiz,
      elenen: [...c.elenen],
      bant,
      serefiye,
      uyarilar: [
        ...uyarilar,
        bant.ornek
          ? "Bölgesel piyasa bandı ve şerefiye katsayıları üzerinden hesaplandı."
          : `Bölgesel piyasa bandı baz alındı (kaynak: ${bant.kaynak}, ${bant.tarih}).`,
      ],
    });
  }

  // Öncelik 4: Elde 1-2 gerçek emsal varsa yine de tahmin üret (boş bırakma)
  if (c.temiz.length > 0) {
    return sonucYap({
      yontem: "ilce",
      guven: "düşük",
      ham: ilceHam.length,
      temiz: c.temiz,
      elenen: c.elenen,
      serefiye,
      uyarilar: [...uyarilar, `Bölgede ${c.temiz.length} adet emsal bulunduğu için güven düzeyi düşük işaretlendi.`],
    });
  }

  return sonucYap({
    yontem: "yok",
    guven: "yok",
    ham: 0,
    temiz: [],
    elenen: [],
    serefiye,
    uyarilar: [...uyarilar, "Bu bölge ve nitelik için henüz emsal veya bölgesel bant verisi tanımlanmamış."],
  });
}