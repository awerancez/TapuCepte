// Bellek içi hız sınırı. Tek sunucu süreci varsayar; çok sunuculu ortamda Redis gibi ortak depo gerekir.
type Kayit = { say: number; ilk: number };
const g = globalThis as unknown as { __tapucepteSinir?: Map<string, Kayit> };
const harita = (g.__tapucepteSinir ??= new Map<string, Kayit>());

// Pencere içinde `limit` kadar kayıt birikmişse engelli sayılır; kalan saniyeyi döndürür (0 = serbest)
export function engelSuresi(anahtar: string, limit: number, pencereMs: number): number {
  const k = harita.get(anahtar);
  if (!k) return 0;
  const gecen = Date.now() - k.ilk;
  if (gecen >= pencereMs) {
    harita.delete(anahtar);
    return 0;
  }
  return k.say >= limit ? Math.ceil((pencereMs - gecen) / 1000) : 0;
}

export function olayKaydet(anahtar: string, pencereMs: number): void {
  const simdi = Date.now();
  if (harita.size > 10000) harita.clear();
  const k = harita.get(anahtar);
  if (!k || simdi - k.ilk >= pencereMs) harita.set(anahtar, { say: 1, ilk: simdi });
  else k.say += 1;
}

export function sinirSifirla(anahtar: string): void {
  harita.delete(anahtar);
}
