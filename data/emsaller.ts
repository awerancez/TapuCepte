export type Emsal = {
  id: string;
  il: string;
  ilce: string;
  mahalle: string;
  nitelik: string;
  m2: number;
  fiyat: number;
  tarih: string;
};

export const emsaller: Emsal[] = [
  { id: "e1", il: "Tekirdağ", ilce: "Çorlu", mahalle: "Hatip", nitelik: "Arsa", m2: 280, fiyat: 1500000, tarih: "2026-08" },
  { id: "e2", il: "Tekirdağ", ilce: "Çorlu", mahalle: "Hatip", nitelik: "Arsa", m2: 350, fiyat: 2300000, tarih: "2026-07" },
  { id: "e3", il: "Tekirdağ", ilce: "Çorlu", mahalle: "Hatip", nitelik: "Arsa", m2: 310, fiyat: 1700000, tarih: "2026-09" },
  { id: "e4", il: "Tekirdağ", ilce: "Çorlu", mahalle: "Hatip", nitelik: "Tarla", m2: 4800, fiyat: 1900000, tarih: "2026-06" },
  { id: "e5", il: "Tekirdağ", ilce: "Çorlu", mahalle: "Hatip", nitelik: "Tarla", m2: 6000, fiyat: 3300000, tarih: "2026-08" },
  { id: "e6", il: "Tekirdağ", ilce: "Çorlu", mahalle: "Hatip", nitelik: "Tarla", m2: 5200, fiyat: 2000000, tarih: "2026-09" },
];
