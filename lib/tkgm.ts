import { norm } from "@/lib/metin";

const BASE = "https://cbsapi.tkgm.gov.tr/megsiswebapi.v3/api";

export type HataKodu = "EKSIK" | "IL" | "ILCE" | "MAHALLE" | "PARSEL" | "SERVIS";

export class TkgmHata extends Error {
  kod: HataKodu;
  oneriler: string[];
  constructor(kod: HataKodu, mesaj: string, oneriler: string[] = []) {
    super(mesaj);
    this.kod = kod;
    this.oneriler = oneriler;
  }
}

async function istek(path: string) {
  try {
    const r = await fetch(BASE + path, {
      headers:
        typeof window === "undefined"
          ? { Accept: "application/json", "User-Agent": "Mozilla/5.0" }
          : { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    let json: unknown = null;
    try {
      json = await r.json();
    } catch {
      json = null;
    }
    return { ok: r.ok, status: r.status, json };
  } catch (e) {
    const err = e as { name?: string; message?: string; cause?: { code?: string; message?: string } };
    const kod = err.name === "TimeoutError" ? "ZAMAN_ASIMI" : err.cause?.code ?? err.cause?.message ?? err.message ?? "bilinmiyor";
    console.error("[tkgm] bağlantı hatası:", path, kod);
    throw new TkgmHata("SERVIS", `TKGM servisine ulaşılamadı (${kod}).`);
  }
}

/* ---------- İl / ilçe / mahalle listeleri (önbellekli) ---------- */

export type Oge = { id: string; text: string };
type Fc = { features?: { properties?: { id?: number | string; text?: string } }[] };

const onbellek = new Map<string, { t: number; v: Oge[] }>();

async function liste(path: string): Promise<Oge[]> {
  const hit = onbellek.get(path);
  if (hit && Date.now() - hit.t < 6 * 3600 * 1000) return hit.v;

  const r = await istek(path);
  if (!r.ok) {
    throw new TkgmHata(
      "SERVIS",
      `TKGM listesi alınamadı (HTTP ${r.status}). Servis bu sunucudan gelen istekleri engelliyor olabilir.`
    );
  }
  const v: Oge[] = ((r.json as Fc)?.features ?? [])
    .flatMap((f) =>
      f.properties?.id != null && f.properties.text
        ? [{ id: String(f.properties.id), text: String(f.properties.text) }]
        : []
    )
    .sort((a, b) => a.text.localeCompare(b.text, "tr"));
  if (!v.length) throw new TkgmHata("SERVIS", "TKGM boş liste döndürdü.");
  onbellek.set(path, { t: Date.now(), v });
  return v;
}

export const ilListesi = () => liste("/idariYapi/ilListe");
export const ilceListesi = (ilId: string) => liste(`/idariYapi/ilceListe/${encodeURIComponent(ilId)}`);
export const mahalleListesi = (ilceId: string) =>
  liste(`/idariYapi/mahalleListe/${encodeURIComponent(ilceId)}`);

/* ---------- Bulanık (fuzzy) isim eşleştirme ---------- */

function mesafe(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function eslestir(liste: Oge[], ad: string): { bulunan: Oge | null; oneriler: string[] } {
  const n = norm(ad);
  if (!n) return { bulunan: null, oneriler: [] };
  const k = liste.map((o) => ({ o, n: norm(o.text) }));

  // 1) birebir
  const tam = k.find((x) => x.n === n);
  if (tam) return { bulunan: tam.o, oneriler: [] };

  // 2) "ile başlıyor" ve "içeriyor" (tek aday varsa kabul)
  const bas = k.filter((x) => x.n.startsWith(n));
  const ice = k.filter((x) => x.n.length >= 3 && (x.n.includes(n) || n.includes(x.n)));
  const adaylar: typeof k = [];
  for (const grup of [bas, ice]) {
    if (grup.length === 1) return { bulunan: grup[0].o, oneriler: [] };
    for (const x of grup) if (!adaylar.includes(x)) adaylar.push(x);
  }

  // 3) yazım hatası toleransı (1-2 harf)
  const sirali = k.map((x) => ({ x, d: mesafe(x.n, n) })).sort((a, b) => a.d - b.d);
  const esik = n.length <= 4 ? 1 : 2;
  if (sirali[0] && sirali[0].d <= esik && (!sirali[1] || sirali[1].d > sirali[0].d)) {
    return { bulunan: sirali[0].x.o, oneriler: [] };
  }

  const oneri = [...adaylar.map((x) => x.o.text), ...sirali.slice(0, 5).map((s) => s.x.o.text)];
  return { bulunan: null, oneriler: [...new Set(oneri)].slice(0, 6) };
}

const mesajYaz = (tur: string, girilen: string, oneri: string[]) =>
  oneri.length
    ? `${tur} "${girilen}" tam eşleşmedi. Şunlardan birini mi demek istediniz: ${oneri.join(", ")}?`
    : `${tur} "${girilen}" bulunamadı. Yazımı kontrol edin.`;

/* ---------- Parsel sorgusu ---------- */

export type Ozellikler = {
  alan: number | null;
  nitelik: string | null;
  mevkii: string | null;
  pafta: string | null;
  il: string | null;
  ilce: string | null;
  mahalle: string | null;
};

export type ParselSonucu = {
  geometry: unknown;
  ozellikler: Ozellikler;
  mahalleId: string;
  merkez: { lat: number; lon: number } | null;
};

type Girdi = { mahalleId?: string; il?: string; ilce?: string; mahalle?: string };

const parselOnbellek = new Map<string, { t: number; v: ParselSonucu }>();

function sayi(x: unknown): number | null {
  if (typeof x === "number") return Number.isFinite(x) ? x : null;
  if (typeof x !== "string") return null;
  let s = x.trim();
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const metin = (x: unknown): string | null => (typeof x === "string" && x.trim() ? x.trim() : null);

function merkezBul(c: unknown): { lat: number; lon: number } | null {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const gez = (x: unknown) => {
    if (!Array.isArray(x)) return;
    if (typeof x[0] === "number" && typeof x[1] === "number") {
      minX = Math.min(minX, x[0]); maxX = Math.max(maxX, x[0]);
      minY = Math.min(minY, x[1]); maxY = Math.max(maxY, x[1]);
    } else x.forEach(gez);
  };
  gez(c);
  return Number.isFinite(minX) ? { lon: (minX + maxX) / 2, lat: (minY + maxY) / 2 } : null;
}

export async function parselSorgula(g: Girdi, ada: string, parsel: string): Promise<ParselSonucu> {
  const adaS = String(ada ?? "").trim();
  const parS = String(parsel ?? "").trim();
  if (!/^\d+$/.test(adaS) || !/^\d+$/.test(parS)) {
    throw new TkgmHata("EKSIK", "Ada ve parsel sadece rakamlardan oluşmalı (ör. Ada: 1253, Parsel: 1).");
  }

  let mahalleId = g.mahalleId;
  if (!mahalleId) {
    if (!g.il || !g.ilce || !g.mahalle) {
      throw new TkgmHata("EKSIK", "İl, ilçe ve mahalle bilgisi eksik.");
    }
    const il = eslestir(await ilListesi(), g.il);
    if (!il.bulunan) throw new TkgmHata("IL", mesajYaz("İl", g.il, il.oneriler), il.oneriler);
    const ilce = eslestir(await ilceListesi(il.bulunan.id), g.ilce);
    if (!ilce.bulunan) throw new TkgmHata("ILCE", mesajYaz("İlçe", g.ilce, ilce.oneriler), ilce.oneriler);
    const mah = eslestir(await mahalleListesi(ilce.bulunan.id), g.mahalle);
    if (!mah.bulunan) throw new TkgmHata("MAHALLE", mesajYaz("Mahalle", g.mahalle, mah.oneriler), mah.oneriler);
    mahalleId = mah.bulunan.id;
  }

  const anahtar = `${mahalleId}/${adaS}/${parS}`;
  const hit = parselOnbellek.get(anahtar);
  if (hit && Date.now() - hit.t < 10 * 60 * 1000) return hit.v;

  const r = await istek(`/parsel/${encodeURIComponent(mahalleId)}/${adaS}/${parS}`);
  if (r.status === 403 || r.status === 429 || r.status >= 502) {
    throw new TkgmHata("SERVIS", `TKGM servisi isteği reddetti (HTTP ${r.status}). Biraz sonra tekrar deneyin.`);
  }
  const j = r.json as { geometry?: unknown; properties?: Record<string, unknown> } | null;
  if (!r.ok || !j || !j.geometry) {
    throw new TkgmHata(
      "PARSEL",
      `Ada ${adaS} içinde ${parS} numaralı parsel bulunamadı. Ada/parsel numarasını tapudan kontrol edin ve mahalleyi doğru seçtiğinizden emin olun (komşu mahalle olabilir). İmar uygulaması görmüş bölgelerde numaralar değişmiş olabilir.`
    );
  }

  const p = j.properties ?? {};
  const sonuc: ParselSonucu = {
    geometry: j.geometry,
    mahalleId,
    merkez: merkezBul((j.geometry as { coordinates?: unknown }).coordinates),
    ozellikler: {
      alan: sayi(p.alan),
      nitelik: metin(p.nitelik),
      mevkii: metin(p.mevkii),
      pafta: metin(p.pafta),
      il: metin(p.ilAd),
      ilce: metin(p.ilceAd),
      mahalle: metin(p.mahalleAd),
    },
  };
  parselOnbellek.set(anahtar, { t: Date.now(), v: sonuc });
  return sonuc;
}
