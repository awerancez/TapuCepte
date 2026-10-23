export type BolgeBandi = {
  il: string;
  ilce: string;
  nitelik: string;
  min: number; // TL/m²
  merkez: number; // TL/m²
  max: number; // TL/m²
  ornek: boolean; // true: demo değeri, gerçek piyasa verisi DEĞİL
  kaynak: string;
  tarih: string; // YYYY-MM
};

// DİKKAT: ornek:true olan satırlar demo içindir, gerçek piyasa verisi DEĞİLDİR.
// Gerçek kaynağınız olunca (kendi topladığınız veri vb.) değerleri ve "kaynak" alanını güncelleyin, ornek:false yapın.
export const BOLGE_BANTLARI: BolgeBandi[] = [
  { il: "Tekirdağ", ilce: "Çorlu", nitelik: "Arsa", min: 5000, merkez: 5700, max: 6500, ornek: true, kaynak: "Demo amaçlı örnek değer", tarih: "2026-10" },
  { il: "Tekirdağ", ilce: "Çorlu", nitelik: "Tarla", min: 380, merkez: 440, max: 520, ornek: true, kaynak: "Demo amaçlı örnek değer", tarih: "2026-10" },
  { il: "Tekirdağ", ilce: "Çerkezköy", nitelik: "Arsa", min: 6500, merkez: 8000, max: 9500, ornek: true, kaynak: "Demo amaçlı örnek değer", tarih: "2026-10" },
];

// Aylık değer artışı katsayısı. 0.01 = %1/ay. Anahtar: "il/ilçe" (küçük harf, Türkçe karaktersiz).
// Boş bırakırsanız eski emsallere düzeltme yapılmaz. Gerçek bir kaynağınız yoksa 0 bırakın.
export const AYLIK_TREND: Record<string, number> = {
  // "tekirdag/corlu": 0.01,
};
export const VARSAYILAN_AYLIK_TREND = 0;
