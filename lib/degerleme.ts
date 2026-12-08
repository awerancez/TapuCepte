import type { GenisIlan } from "@/lib/tipler";
import { norm } from "@/lib/metin";

// Ayarlanabilir eşikler: değiştirirseniz etiket, risk seviyesi ve çubuk rengi birlikte güncellenir
export const MIN_EMSAL = 2; // her kademede gereken temiz emsal sayısı
export const ESIK = { COK_DUSUK: -25, YESIL_ALTI: -3, UYGUN_USTU: 15, YUKSEK_USTU: 30 } as const;

export type Kademe = "mahalle" | "ilce" | "il";
export type Ton = "yesil" | "mavi" | "turuncu" | "kirmizi";
export type SapmaSinifi = "cokdusuk" | "uygun" | "yuksek" | "cokyuksek";
export type HavuzIlani = Pick<GenisIlan, "id" | "il" | "ilce" | "mahalle" | "m2" | "fiyat" | "imar" | "nitelik">;

export type Benzer = { id: string; il: string; ilce: string; mahalle: string; m2: number; fiyat: number; birim: number };

export type Degerleme = {
  kademe: Kademe;
  kademeKisa: string;
  kademeNotu: string;
  imarEtiketi: string;
  benzerler: Benzer[];
  elenen: { benzer: Benzer; sebep: string }[];
  hamSayisi: number;
  ortalama: number; // TL/m²
  medyan: number;
  min: number;
  max: number;
  ilanBirim: number;
  gostergeDeger: number; // ortalama × m²
  fark: number; // istenen fiyat − gösterge değer
  sapmaYuzde: number;
  sinif: SapmaSinifi;
  sapmaEtiketi: string;
  ton: Ton;
  guven: "yüksek" | "orta" | "düşük";
  yorum: string;
};

export const HERO_RENK: Record<Ton, string> = {
  yesil: "text-emerald-300",
  mavi: "text-sky-300",
  turuncu: "text-orange-300",
  kirmizi: "text-rose-300",
};

const KADEMELER: Record<Kademe, { kisa: string; not: string }> = {
  mahalle: { kisa: "Mahalle", not: "Aynı mahalledeki benzer ilanlar baz alındı" },
  ilce: { kisa: "İlçe geneli", not: "İlçe geneli emsaller baz alındı" },
  il: { kisa: "İl geneli", not: "İl geneli emsaller baz alındı" },
};

export function sapmaSinifi(sapma: number): { sinif: SapmaSinifi; etiket: string; ton: Ton } {
  if (sapma < ESIK.COK_DUSUK) return { sinif: "cokdusuk", etiket: "Olağandışı düşük", ton: "yesil" };
  if (sapma <= ESIK.UYGUN_USTU) {
    return { sinif: "uygun", etiket: "Uygun", ton: sapma < ESIK.YESIL_ALTI ? "yesil" : "mavi" };
  }
  if (sapma <= ESIK.YUKSEK_USTU) return { sinif: "yuksek", etiket: "Yüksek", ton: "turuncu" };
  return { sinif: "cokyuksek", etiket: "Çok yüksek", ton: "kirmizi" };
}

// "%70 kadarından" kalıbı, sayıya göre değişen Türkçe ek sorununu önler
export function yuzdelikYorumu(birimler: number[], ilan: number, ifade: string): string {
  const n = birimler.length;
  if (!n) return "";
  const dahaPahali = birimler.filter((b) => b > ilan).length;
  const dahaUcuz = birimler.filter((b) => b < ilan).length;
  if (dahaPahali > dahaUcuz) {
    return `Bu parsel, ${ifade} %${Math.round((dahaPahali / n) * 100)} kadarından daha düşük m² birim fiyata sahip.`;
  }
  if (dahaUcuz > dahaPahali) {
    return `Bu parsel, ${ifade} %${Math.round((dahaUcuz / n) * 100)} kadarından daha yüksek m² birim fiyata sahip.`;
  }
  return `Bu parsel, ${ifade} m² birim fiyatıyla benzer düzeyde.`;
}

const imarAnahtar = (imar: string): string | null => {
  const n = norm(imar);
  return n && !n.includes("bilinmiyor") ? n : null;
};

function kantil(sirali: number[], p: number): number {
  const poz = (sirali.length - 1) * p;
  const alt = Math.floor(poz);
  const ust = Math.ceil(poz);
  return sirali[alt] + (sirali[ust] - sirali[alt]) * (poz - alt);
}

function medyan(sayilar: number[]): number {
  return kantil([...sayilar].sort((a, b) => a - b), 0.5);
}

// 4+ emsalde IQR dışı uç değerleri eler; eleme sonrası MIN_EMSAL'in altına düşülecekse eleme yapılmaz
function temizle(liste: Benzer[]): { temiz: Benzer[]; elenen: { benzer: Benzer; sebep: string }[] } {
  if (liste.length < 4) return { temiz: liste, elenen: [] };
  const s = liste.map((b) => b.birim).sort((a, b) => a - b);
  const q1 = kantil(s, 0.25);
  const q3 = kantil(s, 0.75);
  const alt = q1 - 1.5 * (q3 - q1);
  const ust = q3 + 1.5 * (q3 - q1);
  const temiz: Benzer[] = [];
  const elenen: { benzer: Benzer; sebep: string }[] = [];
  for (const b of liste) {
    if (b.birim < alt || b.birim > ust) {
      elenen.push({
        benzer: b,
        sebep: `IQR sınırı dışında (izinli: ${Math.round(alt).toLocaleString("tr-TR")} – ${Math.round(ust).toLocaleString("tr-TR")} TL/m²)`,
      });
    } else temiz.push(b);
  }
  return temiz.length >= MIN_EMSAL ? { temiz, elenen } : { temiz: liste, elenen: [] };
}

function guvenHesapla(kademe: Kademe, n: number): Degerleme["guven"] {
  if (kademe === "mahalle") return n >= 5 ? "yüksek" : n >= 3 ? "orta" : "düşük";
  if (kademe === "ilce") return n >= 5 ? "orta" : "düşük";
  return "düşük";
}

function olustur(
  ilan: HavuzIlani,
  kademe: Kademe,
  hamSayisi: number,
  t: { temiz: Benzer[]; elenen: { benzer: Benzer; sebep: string }[] }
): Degerleme {
  const birimler = t.temiz.map((b) => b.birim);
  const ort = birimler.reduce((a, b) => a + b, 0) / birimler.length;
  const ilanBirim = ilan.fiyat / ilan.m2;
  const sapma = ((ilanBirim - ort) / ort) * 100;
  const s = sapmaSinifi(sapma);
  const gosterge = ort * ilan.m2;
  const imarKisa = ilan.imar.replace(/\(.*?\)/g, "").trim().toLocaleLowerCase("tr");
  return {
    kademe,
    kademeKisa: KADEMELER[kademe].kisa,
    kademeNotu: KADEMELER[kademe].not,
    imarEtiketi: ilan.imar,
    benzerler: [...t.temiz].sort((a, b) => a.birim - b.birim),
    elenen: t.elenen,
    hamSayisi,
    ortalama: Math.round(ort),
    medyan: Math.round(medyan(birimler)),
    min: Math.round(Math.min(...birimler)),
    max: Math.round(Math.max(...birimler)),
    ilanBirim: Math.round(ilanBirim),
    gostergeDeger: Math.round(gosterge),
    fark: Math.round(ilan.fiyat - gosterge),
    sapmaYuzde: Math.round(sapma * 10) / 10,
    sinif: s.sinif,
    sapmaEtiketi: s.etiket,
    ton: s.ton,
    guven: guvenHesapla(kademe, birimler.length),
    yorum: yuzdelikYorumu(birimler, ilanBirim, `bölgedeki benzer ${imarKisa} ilanların`),
  };
}

// 1) aynı il+ilçe+mahalle+imar  2) aynı il+ilçe+imar  3) aynı il+imar. İlanın kendisi hariç tutulur.
export function kademeliDegerleme(ilan: HavuzIlani, havuz: HavuzIlani[]): Degerleme | null {
  const imar = imarAnahtar(ilan.imar);
  if (!imar || !(ilan.m2 > 0) || !(ilan.fiyat > 0)) return null;
  const nIl = norm(ilan.il);
  const nIlce = norm(ilan.ilce);
  const nMah = norm(ilan.mahalle);

  const il: Benzer[] = [];
  for (const h of havuz) {
    if (h.id === ilan.id || !(h.m2 > 0) || !(h.fiyat > 0)) continue;
    if (imarAnahtar(h.imar) !== imar || norm(h.il) !== nIl) continue;
    il.push({ id: h.id, il: h.il, ilce: h.ilce, mahalle: h.mahalle, m2: h.m2, fiyat: h.fiyat, birim: h.fiyat / h.m2 });
  }
  const ilce = il.filter((b) => norm(b.ilce) === nIlce);
  const mahalle = ilce.filter((b) => norm(b.mahalle) === nMah);

  const sirali: [Kademe, Benzer[]][] = [
    ["mahalle", mahalle],
    ["ilce", ilce],
    ["il", il],
  ];
  for (const [kademe, liste] of sirali) {
    if (liste.length < MIN_EMSAL) continue;
    const t = temizle(liste);
    if (t.temiz.length >= MIN_EMSAL) return olustur(ilan, kademe, liste.length, t);
  }
  return null;
}
