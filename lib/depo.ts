import { promises as fs } from "fs";
import path from "path";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { ilanlar as tohum } from "@/data/ilanlar";
import type { GenisIlan, AcikIlan } from "@/lib/tipler";

export type { GenisIlan, AcikIlan } from "@/lib/tipler";

const DB = path.join(process.cwd(), "data", "ilanlar-db.json");
const ESKI = path.join(process.cwd(), "data", "eklenen.json");
const UPLOADS = path.join(process.cwd(), "data", "uploads");

const ilanNoTuret = (id: string) => String(100000000 + ((parseInt(id, 36) || 0) % 900000000));
const duzelt = (i: GenisIlan): GenisIlan => ({ ...i, ilanNo: i.ilanNo ?? ilanNoTuret(i.id) });

async function yaz(liste: GenisIlan[]) {
  const gecici = DB + ".tmp";
  await fs.writeFile(gecici, JSON.stringify({ surum: 1, ilanlar: liste }, null, 2), "utf-8");
  await fs.rename(gecici, DB);
}

async function yukle(): Promise<GenisIlan[]> {
  let ham: string | null = null;
  try {
    ham = await fs.readFile(DB, "utf-8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  if (ham !== null) {
    const j = JSON.parse(ham) as { ilanlar?: GenisIlan[] };
    return Array.isArray(j.ilanlar) ? j.ilanlar : [];
  }

  // İlk çalıştırma: eski ilanları ve örnek ilanları tek dosyaya taşı
  let eski: GenisIlan[] = [];
  try {
    const v = JSON.parse(await fs.readFile(ESKI, "utf-8"));
    if (Array.isArray(v)) eski = v;
  } catch {
    /* eski dosya yok */
  }
  const simdi = new Date().toISOString();
  const ilk = [
    ...eski.slice().reverse(),
    ...tohum.map((i) => ({ ...i, eklenmeTarihi: simdi }) as GenisIlan),
  ].map(duzelt);
  await yaz(ilk);
  return ilk;
}

// Aynı anda gelen yazma işlemleri birbirini ezmesin
let kuyruk: Promise<unknown> = Promise.resolve();
function sirayla<T>(f: () => Promise<T>): Promise<T> {
  const p = kuyruk.then(f, f);
  kuyruk = p.catch(() => undefined);
  return p;
}

/* ---------- Okuma ---------- */

export async function tumIlanlar(): Promise<GenisIlan[]> {
  return (await yukle()).map(duzelt);
}

export async function ilanBul(id: string): Promise<GenisIlan | undefined> {
  return (await tumIlanlar()).find((i) => i.id === id);
}

// İstemciye gönderilecek hâli (şifre hash'i çıkarılır)
export function acik(i: GenisIlan): AcikIlan {
  const kopya: GenisIlan = { ...i };
  delete kopya.sifreHash;
  return kopya;
}

/* ---------- Yazma ---------- */

export function ilanKaydet(ilan: GenisIlan): Promise<void> {
  return sirayla(async () => {
    const liste = await yukle();
    const kullanilan = new Set(liste.map((i) => duzelt(i).ilanNo));
    let no = ilan.ilanNo;
    while (!no || kullanilan.has(no)) no = String(100000000 + Math.floor(Math.random() * 900000000));
    liste.unshift({ ...ilan, ilanNo: no });
    await yaz(liste);
  });
}

export function ilanGuncelle(id: string, f: (i: GenisIlan) => GenisIlan) {
  return sirayla(async () => {
    const liste = await yukle();
    const k = liste.findIndex((i) => i.id === id);
    if (k < 0) return null;
    const eski = liste[k];
    const yeni = f(eski);
    liste[k] = yeni;
    await yaz(liste);
    return { eski, yeni };
  });
}

export function ilanSil(id: string) {
  return sirayla(async () => {
    const liste = await yukle();
    const silinen = liste.find((i) => i.id === id) ?? null;
    if (!silinen) return null;
    await yaz(liste.filter((i) => i.id !== id));
    return silinen;
  });
}

// Hiçbir ilanda kullanılmayan yüklenmiş fotoğrafları diskten siler
export async function yetimFotolariSil(adaylar: string[]): Promise<void> {
  const kullanilan = new Set((await yukle()).flatMap((i) => i.fotograflar ?? []));
  for (const u of adaylar) {
    const m = /^\/api\/foto\/([a-f0-9]{16}\.(?:jpg|png|webp))$/.exec(u);
    if (m && !kullanilan.has(u)) await fs.unlink(path.join(UPLOADS, m[1])).catch(() => undefined);
  }
}

/* ---------- Yönetim şifresi ---------- */

const sha = (s: string) => createHash("sha256").update(s).digest();

export function sifreHashle(s: string): string {
  const tuz = randomBytes(16).toString("hex");
  return tuz + ":" + scryptSync(s, tuz, 32).toString("hex");
}

export function yetkiVar(ilan: GenisIlan, sifre: string): boolean {
  const admin = process.env.ADMIN_KEY?.trim();
  if (admin && timingSafeEqual(sha(sifre), sha(admin))) return true;
  if (ilan.sifreHash) {
    const [tuz, h] = ilan.sifreHash.split(":");
    if (!tuz || !h) return false;
    const a = scryptSync(sifre, tuz, 32);
    const b = Buffer.from(h, "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  }
  return false;
}
