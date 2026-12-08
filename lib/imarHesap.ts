export const KAT_YUKSEKLIGI = 3.0; // metre
export const KAKS_ONERILER = [0.3, 0.6, 1.2, 1.5];

// "0.40", "0,40", "E=0.40" -> 0.4. Geçersizse null.
export function kaksOku(s?: string | null): number | null {
  if (!s) return null;
  const m = /(\d+(?:[.,]\d+)?)/.exec(s);
  if (!m) return null;
  const n = Number(m[1].replace(",", "."));
  return Number.isFinite(n) && n > 0 && n <= 10 ? n : null;
}

// "3 kat" -> kat:3. "9,50 m" / "Hmax=9.50" -> metre:9.5, kat: floor(9.5 / 3.0) = 3. Birimsiz sayı metre sayılır.
export function gabariOku(s?: string | null): { kat: number | null; metre: number | null } {
  if (!s) return { kat: null, metre: null };
  const m = /(\d+(?:[.,]\d+)?)/.exec(s);
  if (!m) return { kat: null, metre: null };
  const n = Number(m[1].replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return { kat: null, metre: null };
  if (/kat/i.test(s)) {
    const k = Math.floor(n);
    return { kat: k >= 1 ? k : null, metre: null };
  }
  const kat = Math.floor(n / KAT_YUKSEKLIGI + 1e-9);
  return { kat: kat >= 1 ? kat : null, metre: n };
}

export function insaatHesapla(m2: number, fiyat: number, kaks: number, kat?: number) {
  const toplam = m2 * kaks;
  const birim = toplam > 0 ? fiyat / toplam : null;
  const katVar = typeof kat === "number" && kat > 0;
  const katBasina = katVar ? toplam / kat : null;
  const taks = katVar ? kaks / kat : null; // kat başına alan ÷ arsa alanı = KAKS ÷ kat
  return { toplam, birim, katBasina, taks, mumkunDegil: taks !== null && taks > 1 };
}
