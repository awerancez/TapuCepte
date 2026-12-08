// Türkçe sayı yardımcıları.
// "raw": state'te tutulan ham metin. Binlik ayırıcı yok, ondalık ayırıcı NOKTA: "1500000", "302.45", "".
// "görüntü": kullanıcının gördüğü metin. Binlik NOKTA, ondalık VİRGÜL: "1.500.000", "302,45".

export const gruplaTam = (rakamlar: string): string => rakamlar.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// "1.850.000" / "302,5" gibi Türkçe yazılmış değerleri de ham biçime çevirir
export function rawDuzelt(s: string): string {
  const t = s.trim().replace(/\s/g, "");
  if (t.includes(",")) return t.replace(/\./g, "").replace(",", ".");
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return t.replace(/\./g, "");
  return t;
}

export function sayiOku(raw: string): number | null {
  const r = rawDuzelt(raw);
  if (!/^\d+(\.\d+)?$/.test(r)) return null;
  const n = Number(r);
  return Number.isFinite(n) ? n : null;
}

export function rawYap(n: number | null | undefined, ondalik = 2): string {
  if (n === null || n === undefined || !Number.isFinite(n) || n < 0) return "";
  const k = 10 ** ondalik;
  return String(Math.round(n * k) / k);
}

export function bicimle(raw: string | number | null | undefined, ondalik = 0): string {
  if (raw === null || raw === undefined || raw === "") return "";
  const m = /^(\d+)(?:\.(\d+))?$/.exec(rawDuzelt(String(raw)));
  if (!m) return "";
  const tam = m[1].replace(/^0+(?=\d)/, "");
  const ond = ondalik > 0 && m[2] ? m[2].slice(0, ondalik) : "";
  return gruplaTam(tam) + (ond ? "," + ond : "");
}

// "1.500.000" -> "1500000", "302,45" -> "302.45", "5," -> "5"
export function kanonik(gorunum: string): string {
  const [t, o] = gorunum.replace(/\./g, "").split(",");
  if (!t && !o) return "";
  return o ? `${t || "0"}.${o}` : t;
}

// Yazılan metinden yalnızca rakamları (ve izin varsa ilk virgülü) bırakır. Binlik noktaları atılır.
export function temizle(v: string, ondalik: number, maxHane: number): string {
  let tam = "";
  let ond = "";
  let virgul = false;
  for (const c of v) {
    if (c >= "0" && c <= "9") {
      if (virgul) {
        if (ond.length < ondalik) ond += c;
      } else if (tam.length < maxHane) tam += c;
    } else if (c === "," && ondalik > 0 && !virgul) virgul = true;
  }
  tam = tam.replace(/^0+(?=\d)/, "");
  if (virgul && tam === "") tam = "0";
  return virgul ? `${tam},${ond}` : tam;
}

// `adet` kadar anlamlı karakterden (rakam ve virgül) sonraki imleç konumu; noktalar sayılmaz
export function imlecKonumu(gorunum: string, adet: number): number {
  if (adet <= 0) return 0;
  let say = 0;
  for (let i = 0; i < gorunum.length; i++) {
    if (gorunum[i] !== ".") {
      say++;
      if (say === adet) return i + 1;
    }
  }
  return gorunum.length;
}
