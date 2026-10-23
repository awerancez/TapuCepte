import { emsaller, Emsal } from "@/data/emsaller";
import { BOLGE_BANTLARI, AYLIK_TREND, VARSAYILAN_AYLIK_TREND, type BolgeBandi } from "@/data/bolgeVerisi";
import { norm } from "@/lib/metin";

export const MIN_EMSAL = 3; // güvenilir sonuç için gereken temiz emsal sayısı
export const SAPMA_ESIGI = 0.4; // medyandan ±%40

export type Yontem = "mahalle" | "ilce" | "bolgesel" | "yok";
export type Guven = "yüksek" | "orta" | "düşük" | "yok";

export type EmsalKaydi = Emsal & { birimFiyat: number; duzeltilmis: number };
export type ElenenEmsal = { kayit: EmsalKaydi; sebep: string };
export type EmsalSorgusu = { il: string; ilce: string; mahalle: string; nitelik: string };

export type EmsalSonucu = {
  yontem: Yontem;
  yontemEtiketi: string;
  guven: Guven;
  hamSayisi: number;
  temiz: EmsalKaydi[];
  elenen: ElenenEmsal[];
  medyan: number | null; // TL/m²
  ortalama: number | null; // TL/m²
  bant: BolgeBandi | null;
  uyarilar: string[];
};

const ETIKET: Record<Yontem, string> = {
  mahalle: "Veritabanı (aynı mahalle)",
  ilce: "Veritabanı (ilçe geneli)",
  bolgesel: "Bölgesel Algoritma (simülasyon)",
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

/* ---------- Trend düzeltmesi ---------- */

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

function kayitla(e: Emsal, trend: number, simdi: Date): EmsalKaydi {
  const birim = e.fiyat / e.m2;
  return { ...e, birimFiyat: birim, duzeltilmis: birim * Math.pow(1 + trend, aySayisi(e.tarih, simdi)) };
}

/* ---------- Aykırı değer temizleme: IQR + medyandan ±%40 ---------- */

function temizle(liste: EmsalKaydi[]): { temiz: EmsalKaydi[]; elenen: ElenenEmsal[] } {
  let temiz = [...liste];
  const elenen: ElenenEmsal[] = [];
  if (temiz.length < MIN_EMSAL) return { temiz, elenen }; // az veride aykırı değer yargısı yapılmaz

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
        elenen.push({ kayit: k, sebep: `Medyandan %${Math.round(sapma * 100)} sapma (sınır %${SAPMA_ESIGI * 100})` });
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
  bant?: BolgeBandi | null;
};

function sonucYap(p: Parca): EmsalSonucu {
  const degerler = p.temiz.map((k) => k.duzeltilmis);
  let medyan: number | null = degerler.length ? Math.round(medyanHesapla(degerler)) : null;
  let ortalama: number | null = degerler.length
    ? Math.round(degerler.reduce((a, b) => a + b, 0) / degerler.length)
    : null;
  if (p.yontem === "bolgesel" && p.bant) {
    medyan = p.bant.merkez;
    ortalama = null;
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
    uyarilar: p.uyarilar,
  };
}

export function emsalBul(q: EmsalSorgusu, simdi: Date = new Date()): EmsalSonucu {
  const nIl = norm(q.il);
  const nIlce = norm(q.ilce);
  const nMah = norm(q.mahalle);
  const nNit = norm(q.nitelik);
  const trend = trendOrani(q.il, q.ilce);

  const uyarilar: string[] = [];
  if (trend !== 0) {
    uyarilar.push(`Emsal fiyatları aylık %${(trend * 100).toFixed(1)} trend katsayısıyla bugüne taşındı.`);
  }

  const ilceKayitlari = emsaller.filter(
    (e) => e.m2 > 0 && e.fiyat > 0 && norm(e.il) === nIl && norm(e.ilce) === nIlce && norm(e.nitelik) === nNit
  );
  const mahalleHam = ilceKayitlari.filter((e) => norm(e.mahalle) === nMah).map((e) => kayitla(e, trend, simdi));
  const m = temizle(mahalleHam);

  // Öncelik 1: aynı mahalle
  if (m.temiz.length >= MIN_EMSAL) {
    return sonucYap({
      yontem: "mahalle",
      guven: m.temiz.length >= 5 ? "yüksek" : "orta",
      ham: mahalleHam.length,
      temiz: m.temiz,
      elenen: m.elenen,
      uyarilar,
    });
  }

  // Öncelik 2: ilçe geneli
  const ilceHam = ilceKayitlari.map((e) => kayitla(e, trend, simdi));
  const c = temizle(ilceHam);
  if (c.temiz.length >= MIN_EMSAL) {
    const mahSayisi = new Set(c.temiz.map((k) => norm(k.mahalle))).size;
    return sonucYap({
      yontem: "ilce",
      guven: c.temiz.length >= 5 ? "orta" : "düşük",
      ham: ilceHam.length,
      temiz: c.temiz,
      elenen: c.elenen,
      uyarilar: [
        ...uyarilar,
        `Aynı mahallede yeterli emsal yok (${m.temiz.length}). İlçe genelindeki ${mahSayisi} mahalleden emsal kullanıldı, mahalle farkı sonucu etkileyebilir.`,
      ],
    });
  }

  // Öncelik 3: bölgesel tahmin bandı (SİMÜLASYON, emsal değildir)
  const bant = BOLGE_BANTLARI.find((b) => norm(b.il) === nIl && norm(b.ilce) === nIlce && norm(b.nitelik) === nNit);
  if (bant) {
    return sonucYap({
      yontem: "bolgesel",
      guven: "düşük",
      ham: ilceHam.length,
      temiz: [],
      elenen: [...c.elenen],
      bant,
      uyarilar: [
        ...uyarilar,
        bant.ornek
          ? "Bu değer gerçek piyasa verisi değil, demo amaçlı örnek bölgesel banttır."
          : `Bu değer gerçek satış emsali değil, bölgesel tahmin bandıdır (kaynak: ${bant.kaynak}, ${bant.tarih}).`,
      ],
    });
  }

  // Elde 1-2 gerçek emsal var: göster ama güvenilir sayma
  if (m.temiz.length > 0) {
    return sonucYap({
      yontem: "mahalle",
      guven: "düşük",
      ham: mahalleHam.length,
      temiz: m.temiz,
      elenen: m.elenen,
      uyarilar: [...uyarilar, `Sadece ${m.temiz.length} emsal var, sonuçlar güvenilir değildir.`],
    });
  }

  return sonucYap({
    yontem: "yok",
    guven: "yok",
    ham: 0,
    temiz: [],
    elenen: [],
    uyarilar: [...uyarilar, "Bu bölge ve nitelik için emsal ya da bölgesel bant verisi yok."],
  });
}
