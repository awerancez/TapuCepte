import { createHmac, randomInt, timingSafeEqual } from "crypto";

// Bellek içi OTP deposu (tek sunucu süreci). Kodun kendisi saklanmaz, yalnızca HMAC'i.
export const KOD_SURESI_MS = 3 * 60 * 1000;
export const YENIDEN_GONDER_MS = 30 * 1000;
const GONDERIM_PENCERE_MS = 15 * 60 * 1000;
const MAX_GONDERIM = 5;
const MAX_DENEME = 5;
const DOGRULANMIS_SAKLAMA_MS = 30 * 60 * 1000;

type Kayit = {
  uid: string;
  kodHmac: string; // boşsa aktif kod yok
  bitis: number;
  deneme: number;
  gonderimler: number[];
  hedef: string;
  yeniTelefon: boolean;
  dogrulandi: boolean;
  dogrulandiAt: number;
};

const g = globalThis as unknown as { __tapucepteOtp?: Map<string, Kayit> };
const depo = (g.__tapucepteOtp ??= new Map<string, Kayit>());

function gizli(): string {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET tanımlı değil.");
  return s;
}
const imza = (sid: string, kod: string) => createHmac("sha256", gizli()).update(`${sid}:${kod}`).digest("hex");

function temizle() {
  const t = Date.now();
  depo.forEach((v, k) => {
    const son = v.gonderimler.length ? v.gonderimler[v.gonderimler.length - 1] : 0;
    const eski = v.dogrulandi ? t - v.dogrulandiAt > DOGRULANMIS_SAKLAMA_MS : t - son > GONDERIM_PENCERE_MS;
    if (eski) depo.delete(k);
  });
}

export type HazirSonuc =
  | { ok: true; kod: string; sure: number; yenidenSn: number }
  | { ok: false; sebep: "bekle" | "limit"; bekleSn: number };

export function kodHazirla(sid: string, uid: string, hedef: string, yeniTelefon: boolean): HazirSonuc {
  temizle();
  const simdi = Date.now();
  const gecmis = (depo.get(sid)?.gonderimler ?? []).filter((t) => simdi - t < GONDERIM_PENCERE_MS);
  const son = gecmis.length ? gecmis[gecmis.length - 1] : 0;
  if (son && simdi - son < YENIDEN_GONDER_MS) {
    return { ok: false, sebep: "bekle", bekleSn: Math.ceil((YENIDEN_GONDER_MS - (simdi - son)) / 1000) };
  }
  if (gecmis.length >= MAX_GONDERIM) {
    return { ok: false, sebep: "limit", bekleSn: Math.ceil((GONDERIM_PENCERE_MS - (simdi - gecmis[0])) / 1000) };
  }
  const kod = String(randomInt(0, 1_000_000)).padStart(6, "0");
  depo.set(sid, {
    uid,
    kodHmac: imza(sid, kod),
    bitis: simdi + KOD_SURESI_MS,
    deneme: 0,
    gonderimler: [...gecmis, simdi],
    hedef,
    yeniTelefon,
    dogrulandi: false,
    dogrulandiAt: 0,
  });
  return { ok: true, kod, sure: KOD_SURESI_MS / 1000, yenidenSn: YENIDEN_GONDER_MS / 1000 };
}

// SMS gönderilemediyse hakkı geri ver
export function kodGeriAl(sid: string): void {
  const k = depo.get(sid);
  if (!k) return;
  k.gonderimler.pop();
  k.kodHmac = "";
  k.bitis = 0;
}

export type DogrulaSonuc =
  | { durum: "ok"; hedef: string; yeniTelefon: boolean }
  | { durum: "yok" | "sure" | "limit" }
  | { durum: "hatali"; kalan: number };

export function kodDogrula(sid: string, uid: string, kod: string): DogrulaSonuc {
  const k = depo.get(sid);
  if (!k || k.uid !== uid || !k.kodHmac) return { durum: "yok" };
  if (Date.now() > k.bitis) {
    k.kodHmac = "";
    return { durum: "sure" };
  }
  if (k.deneme >= MAX_DENEME) {
    k.kodHmac = "";
    return { durum: "limit" };
  }
  k.deneme += 1;
  const a = Buffer.from(imza(sid, kod), "hex");
  const b = Buffer.from(k.kodHmac, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    if (k.deneme >= MAX_DENEME) {
      k.kodHmac = "";
      return { durum: "limit" };
    }
    return { durum: "hatali", kalan: MAX_DENEME - k.deneme };
  }
  k.kodHmac = "";
  k.dogrulandi = true;
  k.dogrulandiAt = Date.now();
  return { durum: "ok", hedef: k.hedef, yeniTelefon: k.yeniTelefon };
}

export function otpDogrulandi(sid?: string, uid?: string): boolean {
  if (!sid || !uid) return false;
  const k = depo.get(sid);
  return !!k && k.uid === uid && k.dogrulandi && Date.now() - k.dogrulandiAt < DOGRULANMIS_SAKLAMA_MS;
}
