import { promises as fs } from "fs";
import path from "path";
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { telefonNormalize } from "@/lib/telefon";

export type KullaniciKaydi = {
  id: string;
  ad: string;
  eposta: string;
  telefon?: string; // 905551234567
  telefonDogrulandi?: boolean;
  sifreHash?: string;
  saglayicilar: string[];
  epostaDogrulandi: boolean;
  hesapTuru: "bireysel" | "kurumsal";
  firma?: string;
  yetkiBelgeNo?: string;
  olusturma: string;
};

export const DEMO_EPOSTA = "demo@tapucepte.com";
const DOSYA = path.join(process.cwd(), "data", "kullanicilar.json");

async function yukle(): Promise<KullaniciKaydi[]> {
  try {
    const j = JSON.parse(await fs.readFile(DOSYA, "utf-8"));
    return Array.isArray(j) ? (j as KullaniciKaydi[]) : [];
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

async function yaz(liste: KullaniciKaydi[]) {
  await fs.mkdir(path.dirname(DOSYA), { recursive: true });
  const gecici = DOSYA + ".tmp";
  await fs.writeFile(gecici, JSON.stringify(liste, null, 2), "utf-8");
  await fs.rename(gecici, DOSYA);
}

// Aynı anda gelen yazmalar birbirini ezmesin (dev'de farklı paketler arasında da paylaşılsın diye globalThis)
const g = globalThis as unknown as { __tapucepteKuyruk?: Promise<unknown> };
function sirayla<T>(f: () => Promise<T>): Promise<T> {
  const onceki = g.__tapucepteKuyruk ?? Promise.resolve();
  const p = onceki.then(f, f);
  g.__tapucepteKuyruk = p.catch(() => undefined);
  return p;
}

/* ---------- Şifre (scrypt + tuz) ---------- */

function sifreHashle(s: string): string {
  const tuz = randomBytes(16).toString("hex");
  return `${tuz}:${scryptSync(s, tuz, 32).toString("hex")}`;
}

function sifreEslesir(s: string, hash?: string): boolean {
  const [tuz, h] = (hash ?? "").split(":");
  const a = scryptSync(s, tuz || "0".repeat(32), 32); // kullanıcı yoksa da aynı süreyi harca
  if (!tuz || !h) return false;
  const b = Buffer.from(h, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/* ---------- Okuma ---------- */

export async function kullaniciBul(id: string): Promise<KullaniciKaydi | null> {
  return (await yukle()).find((k) => k.id === id) ?? null;
}

export async function sifreyleBul(eposta: string, sifre: string): Promise<KullaniciKaydi | null> {
  const k = (await yukle()).find((x) => x.eposta === eposta);
  const ok = sifreEslesir(sifre, k?.sifreHash);
  return k && ok ? k : null;
}

/* ---------- Yazma ---------- */

// null: bu e-posta zaten kayıtlı
export function kullaniciOlustur(g: {
  ad: string;
  eposta: string;
  telefon: string;
  sifre: string;
  firma?: string;
  yetkiBelgeNo?: string;
}): Promise<KullaniciKaydi | null> {
  return sirayla(async () => {
    const liste = await yukle();
    if (liste.some((k) => k.eposta === g.eposta)) return null;
    const k: KullaniciKaydi = {
      id: randomUUID(),
      ad: g.ad,
      eposta: g.eposta,
      telefon: g.telefon,
      telefonDogrulandi: false,
      sifreHash: sifreHashle(g.sifre),
      saglayicilar: ["credentials"],
      epostaDogrulandi: false, // e-posta doğrulama servisi yok
      hesapTuru: g.firma ? "kurumsal" : "bireysel",
      firma: g.firma,
      yetkiBelgeNo: g.yetkiBelgeNo,
      olusturma: new Date().toISOString(),
    };
    liste.push(k);
    await yaz(liste);
    return k;
  });
}

// Google/Apple girişi. Sağlayıcı e-postayı doğrulamıştır (signIn callback'inde kontrol edilir).
export function oauthKullanici(eposta: string, ad: string, saglayici: string): Promise<KullaniciKaydi> {
  return sirayla(async () => {
    const liste = await yukle();
    let k = liste.find((x) => x.eposta === eposta);
    if (!k) {
      k = {
        id: randomUUID(),
        ad,
        eposta,
        saglayicilar: [saglayici],
        epostaDogrulandi: true,
        hesapTuru: "bireysel",
        olusturma: new Date().toISOString(),
      };
      liste.push(k);
    } else {
      if (!k.epostaDogrulandi) {
        // E-postası doğrulanmamış bir parola hesabı ele geçirilmiş olabilir (başkası senin adresinle kayıt açmış olabilir).
        // E-postanın gerçek sahibi sağlayıcıdan geldiği için parola ve telefon sıfırlanır.
        delete k.sifreHash;
        delete k.telefon;
        delete k.telefonDogrulandi;
        k.epostaDogrulandi = true;
      }
      if (!k.saglayicilar.includes(saglayici)) k.saglayicilar.push(saglayici);
    }
    await yaz(liste);
    return k;
  });
}

export function telefonKaydet(id: string, telefon: string): Promise<void> {
  return sirayla(async () => {
    const liste = await yukle();
    const k = liste.find((x) => x.id === id);
    if (!k) return;
    k.telefon = telefon;
    k.telefonDogrulandi = true;
    await yaz(liste);
  });
}

export function telefonDogrulandiYap(id: string): Promise<void> {
  return sirayla(async () => {
    const liste = await yukle();
    const k = liste.find((x) => x.id === id);
    if (!k || k.telefonDogrulandi) return;
    k.telefonDogrulandi = true;
    await yaz(liste);
  });
}

export function demoKullanici(): Promise<KullaniciKaydi> {
  return sirayla(async () => {
    const liste = await yukle();
    const tel = telefonNormalize(process.env.DEMO_TELEFON ?? "") ?? "905550000000";
    let k = liste.find((x) => x.eposta === DEMO_EPOSTA);
    let degisti = false;
    if (!k) {
      k = {
        id: randomUUID(),
        ad: "Demo Kullanıcı",
        eposta: DEMO_EPOSTA,
        saglayicilar: ["demo"],
        epostaDogrulandi: true,
        hesapTuru: "bireysel",
        olusturma: new Date().toISOString(),
      };
      liste.push(k);
      degisti = true;
    }
    if (k.telefon !== tel) {
      k.telefon = tel;
      k.telefonDogrulandi = true;
      degisti = true;
    }
    if (degisti) await yaz(liste);
    return k;
  });
}
