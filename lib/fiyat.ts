import type { Ilan } from "@/data/ilanlar";
import type { Emsal } from "@/data/emsaller";
import type { BolgeBandi } from "@/data/bolgeVerisi";
import { emsalBul, MIN_EMSAL, type Yontem, type Guven } from "@/lib/emsalArayici";

export type FiyatAnalizi = {
  emsalSayisi: number; // temizlenmiş emsal sayısı
  hamEmsalSayisi: number;
  elenenSayisi: number;
  emsaller: (Emsal & { birimFiyat: number })[];
  elenenler: { id: string; tarih: string; m2: number; fiyat: number; birimFiyat: number; sebep: string }[];
  ilanBirimFiyat: number;
  ortalamaBirimFiyat: number | null;
  medyanBirimFiyat: number | null;
  sapmaYuzde: number | null; // + ise ilan pahalı, - ise ucuz
  yeterliVeri: boolean; // sadece gerçek veriden (mahalle/ilçe) ve en az 3 temiz emsalle true
  yontem: Yontem;
  yontemEtiketi: string;
  guven: Guven;
  bant: BolgeBandi | null;
  uyarilar: string[];
};

export function fiyatAnalizi(ilan: Pick<Ilan, "il" | "ilce" | "mahalle" | "nitelik" | "m2" | "fiyat">): FiyatAnalizi {
  const s = emsalBul({ il: ilan.il, ilce: ilan.ilce, mahalle: ilan.mahalle, nitelik: ilan.nitelik });
  const ilanBirimFiyat = Math.round(ilan.fiyat / ilan.m2);
  const sapma =
    s.medyan && s.medyan > 0 ? Math.round(((ilanBirimFiyat - s.medyan) / s.medyan) * 1000) / 10 : null;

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
  };
}
