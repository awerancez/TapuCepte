// Türkçe karakterleri sadeleştirir: "HATİP MAH." -> "hatip"
export function katla(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function norm(s: string): string {
  return katla(s)
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(mahallesi|mahalle|mah|mh|koyu|koy)\b/g, " ")
    .replace(/[^a-z0-9]/g, "");
}

// "HATİP" -> "Hatip", "ÇORLU" -> "Çorlu"
export function titleTr(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/(^|[\s\-\/(])(\p{L})/gu, (_m, a: string, b: string) => a + b.toLocaleUpperCase("tr"));
}
