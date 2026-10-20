import { NextResponse } from "next/server";

const BASE = "https://cbsapi.tkgm.gov.tr/megsiswebapi.v3/api";

// Basit Hafıza Önbelleği (IP Engeline Takılmamak İçin)
const cache = new Map<string, { data: any; expire: number }>();

function getCache(key: string) {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() > item.expire) {
    cache.delete(key);
    return null;
  }
  return item.data;
}

function setCache(key: string, data: any, ttlMinutes = 60) {
  cache.set(key, { data, expire: Date.now() + ttlMinutes * 60 * 1000 });
}

// Türkçe karakter ve mahalle/köy takılarını temizleyen güçlü normalizasyon
const norm = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/\b(mahallesi|mahalle|mah|koyu|koy)\b/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();

// Yeniden denemeli (Retry) ve zaman aşımlı esnek Fetch fonksiyonu
async function fetchWithRetry(url: string, retries = 3, delay = 500): Promise<any> {
  const cached = getCache(url);
  if (cached) return cached;

  for (let i = 0; i < retries; i++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 sn timeout

      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7",
          Referer: "https://parselsorgu.tkgm.gov.tr/",
          Origin: "https://parselsorgu.tkgm.gov.tr",
          "Sec-Fetch-Dest": "empty",
          "Sec-Fetch-Mode": "cors",
          "Sec-Fetch-Site": "same-site",
        },
        cache: "no-store",
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        setCache(url, data);
        return data;
      }
    } catch (e) {
      // Hata durumunda tekrar denemeden önce bekle
      if (i < retries - 1) {
        await new Promise((r) => setTimeout(r, delay * (i + 1)));
      }
    }
  }
  return null;
}

type Oge = { id: number | string; text: string };

const ogeler = (j: any): Oge[] => {
  if (!j) return [];
  if (Array.isArray(j)) return j.map((x) => ({ id: x.id ?? x.ogrenimId, text: x.tanim ?? x.text ?? x.ad }));
  if (j.features) return j.features.map((f: any) => f.properties);
  return [];
};

const bul = (liste: Oge[], ad: string) => {
  if (!liste || liste.length === 0) return null;
  const n = norm(ad);
  let eks = liste.find((o) => norm(o.text) === n);
  if (eks) return eks;
  eks = liste.find((o) => norm(o.text).includes(n) || n.includes(norm(o.text)));
  if (eks) return eks;
  return liste[0] ?? null;
};

export async function GET(req: Request) {
  try {
    const p = new URL(req.url).searchParams;
    const il = p.get("il") ?? "";
    const ilce = p.get("ilce") ?? "";
    const mahalle = p.get("mahalle") ?? "";
    const ada = p.get("ada") ?? "";
    const parsel = p.get("parsel") ?? "";

    if (!il || !ilce || !mahalle || !ada || !parsel) {
      return NextResponse.json(
        { hata: "Lütfen İl, İlçe, Mahalle, Ada ve Parsel bilgilerini eksiksiz girin." },
        { status: 400 }
      );
    }

    // 1. Il Liste
    const ilData = await fetchWithRetry(`${BASE}/idariYapi/ilListe`);
    const ilO = bul(ogeler(ilData), il);
    if (!ilO) return NextResponse.json({ hata: `"${il}" ili bulunamadı.` }, { status: 404 });

    // 2. Ilce Liste
    const ilceData = await fetchWithRetry(`${BASE}/idariYapi/ilceListe/${ilO.id}`);
    const ilceO = bul(ogeler(ilceData), ilce);
    if (!ilceO) return NextResponse.json({ hata: `"${ilce}" ilçesi bulunamadı.` }, { status: 404 });

    // 3. Mahalle Liste
    const mahData = await fetchWithRetry(`${BASE}/idariYapi/mahalleListe/${ilceO.id}`);
    const mahO = bul(ogeler(mahData), mahalle);
    if (!mahO) return NextResponse.json({ hata: `"${mahalle}" mahallesi bulunamadı.` }, { status: 404 });

    // 4. Parsel Sorgu
    const j = await fetchWithRetry(`${BASE}/parsel/${mahO.id}/${encodeURIComponent(ada)}/${encodeURIComponent(parsel)}`);
    if (!j || !j.geometry) {
      return NextResponse.json(
        { hata: `${il} / ${ilce} / ${mahalle} konumunda Ada: ${ada}, Parsel: ${parsel} kaydı bulunamadı.` },
        { status: 404 }
      );
    }

    return NextResponse.json({ geometry: j.geometry, ozellikler: j.properties });
  } catch (e) {
    console.error("TKGM Servis Hatasi:", e);
    return NextResponse.json(
      { hata: "TKGM Servisine ulaşılamıyor. Lütfen birkaç saniye sonra tekrar deneyin." },
      { status: 500 }
    );
  }
}
