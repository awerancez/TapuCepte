import { norm } from "@/lib/metin";
import { Ilan } from "@/data/ilanlar";
import { emsaller, Emsal } from "@/data/emsaller";

export type FiyatAnalizi = {
  emsalSayisi: number;
  emsaller: (Emsal & { birimFiyat: number })[];
  ilanBirimFiyat: number;
  ortalamaBirimFiyat: number | null;
  medyanBirimFiyat: number | null;
  sapmaYuzde: number | null;
  yeterliVeri: boolean;
};

function medyan(sayilar: number[]): number {
  const s = [...sayilar].sort((a, b) => a - b);
  const o = Math.floor(s.length / 2);
  return s.length % 2 ? s[o] : (s[o - 1] + s[o]) / 2;
}

export function fiyatAnalizi(ilan: Ilan): FiyatAnalizi {
  const benzer = emsaller
    .filter(
      (e) =>
        norm(e.il) === norm(ilan.il) &&
        norm(e.ilce) === norm(ilan.ilce) &&
        norm(e.mahalle) === norm(ilan.mahalle) &&
        norm(e.nitelik) === norm(ilan.nitelik)
    )
    .map((e) => ({ ...e, birimFiyat: Math.round(e.fiyat / e.m2) }));

  const ilanBirimFiyat = Math.round(ilan.fiyat / ilan.m2);

  if (benzer.length === 0) {
    return {
      emsalSayisi: 0,
      emsaller: [],
      ilanBirimFiyat,
      ortalamaBirimFiyat: null,
      medyanBirimFiyat: null,
      sapmaYuzde: null,
      yeterliVeri: false,
    };
  }

  const birimler = benzer.map((e) => e.birimFiyat);
  const ortalama = Math.round(birimler.reduce((a, b) => a + b, 0) / birimler.length);
  const med = Math.round(medyan(birimler));
  const sapma = Math.round(((ilanBirimFiyat - med) / med) * 1000) / 10;

  return {
    emsalSayisi: benzer.length,
    emsaller: benzer,
    ilanBirimFiyat,
    ortalamaBirimFiyat: ortalama,
    medyanBirimFiyat: med,
    sapmaYuzde: sapma,
    yeterliVeri: benzer.length >= 3,
  };
}
