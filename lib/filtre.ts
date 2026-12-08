import { norm } from "@/lib/metin";

export type Filtre = {
  q: string;
  il: string;
  ilce: string;
  mahalle: string;
  minFiyat: string;
  maxFiyat: string;
  minM2: string;
  maxM2: string;
  imar: string[];
};

export const BOS_FILTRE: Filtre = {
  q: "", il: "", ilce: "", mahalle: "",
  minFiyat: "", maxFiyat: "", minM2: "", maxM2: "", imar: [],
};

export const IMAR_FILTRELERI = [
  { kod: "konut", ad: "Konut imarlı", anahtar: "konut" },
  { kod: "ticari", ad: "Ticari imarlı", anahtar: "ticari" },
  { kod: "sanayi", ad: "Sanayi imarlı", anahtar: "sanayi" },
  { kod: "karma", ad: "Karma imarlı", anahtar: "karma" },
  { kod: "imarsiz", ad: "İmarsız (tarım)", anahtar: "imarsiz" },
  { kod: "bilinmiyor", ad: "Bilinmiyor", anahtar: "bilinmiyor" },
];

// "1.850.000" -> 1850000, "302,5" -> 302.5, "302.5" -> 302.5
export function sayiCevir(s: string): number | null {
  let t = s.trim().replace(/\s/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

type Sp = Record<string, string | string[] | undefined>;
const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v ?? "").trim().slice(0, 100);

export function filtreOku(sp: Sp): Filtre {
  const kodlar = IMAR_FILTRELERI.map((x) => x.kod);
  return {
    q: tek(sp.q),
    il: tek(sp.il),
    ilce: tek(sp.ilce),
    mahalle: tek(sp.mahalle),
    minFiyat: tek(sp.minFiyat),
    maxFiyat: tek(sp.maxFiyat),
    minM2: tek(sp.minM2),
    maxM2: tek(sp.maxM2),
    imar: tek(sp.imar).split(",").filter((k) => kodlar.includes(k)),
  };
}

export function filtreQuery(f: Filtre): string {
  const p = new URLSearchParams();
  (["q", "il", "ilce", "mahalle", "minFiyat", "maxFiyat", "minM2", "maxM2"] as const).forEach((k) => {
    let v = f[k].trim();
    if (k === "minFiyat" || k === "maxFiyat" || k === "minM2" || k === "maxM2") {
      const n = sayiCevir(v); // "1.500.000" ya da "1500000" -> 1500000
      v = n === null ? "" : String(Math.round(n * 100) / 100);
    }
    if (v) p.set(k, v);
  });
  if (f.imar.length) p.set("imar", f.imar.join(","));
  return p.toString();
}

export const filtreAktif = (f: Filtre) => filtreQuery(f) !== "";

export function filtreEtiketleri(f: Filtre): string[] {
  const e: string[] = [];
  const tl = (s: string) => (sayiCevir(s) ?? 0).toLocaleString("tr-TR");
  if (f.q) e.push(`"${f.q}"`);
  const konum = [f.il, f.ilce, f.mahalle].filter(Boolean).join(" / ");
  if (konum) e.push(konum);
  if (f.minFiyat || f.maxFiyat) {
    e.push(`Fiyat: ${f.minFiyat ? tl(f.minFiyat) : "0"} - ${f.maxFiyat ? tl(f.maxFiyat) : "∞"} TL`);
  }
  if (f.minM2 || f.maxM2) {
    e.push(`Alan: ${f.minM2 ? tl(f.minM2) : "0"} - ${f.maxM2 ? tl(f.maxM2) : "∞"} m²`);
  }
  if (f.imar.length) {
    e.push("İmar: " + IMAR_FILTRELERI.filter((x) => f.imar.includes(x.kod)).map((x) => x.ad).join(", "));
  }
  return e;
}

type Aranabilir = {
  il: string; ilce: string; mahalle: string; ada: string; parsel: string;
  m2: number; fiyat: number; nitelik: string; imar: string;
  ilanNo?: string;
};

export function filtrele<T extends Aranabilir>(liste: T[], f: Filtre): T[] {
  const minF = sayiCevir(f.minFiyat);
  const maxF = sayiCevir(f.maxFiyat);
  const minA = sayiCevir(f.minM2);
  const maxA = sayiCevir(f.maxM2);
  const nIl = norm(f.il);
  const nIlce = norm(f.ilce);
  const nMah = norm(f.mahalle);
  const tokenlar = f.q.split(/\s+/).map(norm).filter(Boolean);
  const imarAnahtar = IMAR_FILTRELERI.filter((x) => f.imar.includes(x.kod)).map((x) => x.anahtar);

  return liste.filter((i) => {
    if (nIl && norm(i.il) !== nIl) return false;
    if (nIlce && norm(i.ilce) !== nIlce) return false;
    if (nMah) {
      const m = norm(i.mahalle);
      if (!m || !(m === nMah || m.includes(nMah) || nMah.includes(m))) return false;
    }
    if (minF !== null && i.fiyat < minF) return false;
    if (maxF !== null && i.fiyat > maxF) return false;
    if (minA !== null && i.m2 < minA) return false;
    if (maxA !== null && i.m2 > maxA) return false;
    if (imarAnahtar.length) {
      const im = norm(i.imar);
      if (!imarAnahtar.some((a) => im.includes(a))) return false;
    }
    if (tokenlar.length) {
      const saman = [i.il, i.ilce, i.mahalle, `${i.ada}/${i.parsel}`, i.nitelik, i.imar, i.ilanNo ?? ""].map(norm).join("|");
      if (!tokenlar.every((t) => saman.includes(t))) return false;
    }
    return true;
  });
}
