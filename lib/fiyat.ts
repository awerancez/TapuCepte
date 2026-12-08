import type { Ilan } from "@/data/ilanlar";
import type { Emsal } from "@/data/emsaller";
import type { BolgeBandi } from "@/data/bolgeVerisi";
import { emsalBul, MIN_EMSAL, type Yontem, type Guven } from "@/lib/emsalArayici";
import { kademeliDegerleme, sapmaSinifi, type Degerleme, type HavuzIlani, type Ton } from "@/lib/degerleme";

export { sapmaSinifi, HERO_RENK, ESIK } from "@/lib/degerleme";
export type { Degerleme, Ton } from "@/lib/degerleme";

export type FiyatYontemi = Yontem | "il";

export type FiyatAnalizi = {
  emsalSayisi: number; // temizlenmiş emsal sayısı
  hamEmsalSayisi: number;
  elenenSayisi: number;
  emsaller: (Emsal & { birimFiyat: number })[]; // yalnızca eski test emsal yolunda dolu
  elenenler: { id: string; tarih: string; m2: number; fiyat: number; birimFiyat: number; sebep: string }[];
  ilanBirimFiyat: number;
  ortalamaBirimFiyat: number | null;
  medyanBirimFiyat: number | null;
  sapmaYuzde: number | null; // + ise ilan pahalı, - ise ucuz
  yeterliVeri: boolean;
  yontem: FiyatYontemi;
  yontemEtiketi: string;
  guven: Guven;
  bant: BolgeBandi | null;
  uyarilar: string[];
  // kademeli değerleme (benzer ilanlar). Sonuç yoksa null ve eski yola düşülür.
  degerleme: Degerleme | null;
  sapmaTon: Ton | null;
  sapmaEtiketi: string | null;
};

type FiyatGirdisi = Pick<Ilan, "id" | "il" | "ilce" | "mahalle" | "nitelik" | "imar" | "m2" | "fiyat">;

// havuz: platformdaki tüm ilanlar. Verilirse önce kademeli (mahalle -> ilçe -> il) benzer ilan değerlemesi denenir.
export function fiyatAnalizi(ilan: FiyatGirdisi, havuz?: HavuzIlani[]): FiyatAnalizi {
  const ilanBirimFiyat = Math.round(ilan.fiyat / ilan.m2);
  const d = havuz ? kademeliDegerleme(ilan, havuz) : null;

  if (d) {
    return {
      emsalSayisi: d.benzerler.length,
      hamEmsalSayisi: d.hamSayisi,
      elenenSayisi: d.elenen.length,
      emsaller: [],
      elenenler: [],
      ilanBirimFiyat,
      ortalamaBirimFiyat: d.ortalama,
      medyanBirimFiyat: d.medyan,
      sapmaYuzde: d.sapmaYuzde,
      yeterliVeri: true,
      yontem: d.kademe,
      yontemEtiketi: `Benzer ilanlar (${d.kademeKisa})`,
      guven: d.guven,
      bant: null,
      uyarilar: [],
      degerleme: d,
      sapmaTon: d.ton,
      sapmaEtiketi: d.sapmaEtiketi,
    };
  }

  // Eski yol: test emsal verisi / bölgesel bant
  const s = emsalBul({ il: ilan.il, ilce: ilan.ilce, mahalle: ilan.mahalle, nitelik: ilan.nitelik });
  const sapma = s.medyan && s.medyan > 0 ? Math.round(((ilanBirimFiyat - s.medyan) / s.medyan) * 1000) / 10 : null;
  const sinif = sapma !== null ? sapmaSinifi(sapma) : null;

  return {
    emsalSayisi: s.temiz.length,
    hamEmsalSayisi: s.hamSayisi,
    elenenSayisi: s.elenen.length,
    emsaller: s.temiz.map((k) => ({
      id: k.id, il: k.il, ilce: k.ilce, mahalle: k.mahalle, nitelik: k.nitelik,
      m2: k.m2, fiyat: k.fiyat, tarih: k.tarih, birimFiyat: Math.round(k.birimFiyat),
    })),
    elenenler: s.elenen.map((e) => ({
      id: e.kayit.id, tarih: e.kayit.tarih, m2: e.kayit.m2, fiyat: e.kayit.fiyat,
      birimFiyat: Math.round(e.kayit.birimFiyat), sebep: e.sebep,
    })),
    ilanBirimFiyat,
    ortalamaBirimFiyat: s.ortalama,
    medyanBirimFiyat: s.medyan,
    sapmaYuzde: sapma,
    yeterliVeri: (s.yontem === "mahalle" || s.yontem === "ilce") && s.temiz.length >= MIN_EMSAL,
    yontem: s.yontem,
    yontemEtiketi: s.yontemEtiketi,
    guven: s.guven,
    bant: s.bant,
    uyarilar: s.uyarilar,
    degerleme: null,
    sapmaTon: sinif ? sinif.ton : null,
    sapmaEtiketi: sinif ? sinif.etiket : null,
  };
}// Ekranda gösterim için: "100000" -> "100.000"
export function binlikFormatla(deger: string | number): string {
  const sadeceRakam = String(deger).replace(/\D/g, "");
  if (!sadeceRakam) return "";
  return Number(sadeceRakam).toLocaleString("tr-TR");
}

// Hesaplama ve kaydetme için: "100.000" -> 100000 (veya boşsa "")
export function binlikTemizle(deger: string): string {
  return deger.replace(/\D/g, "");
}
