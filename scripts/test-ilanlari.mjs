import { existsSync, readFileSync, writeFileSync } from "node:fs";

const DB = "data/ilanlar-db.json";
const ISARET = "[TEST VERİSİ]";
const komut = process.argv[2];

if (!["ekle", "sil"].includes(komut ?? "")) {
  console.error("Kullanım: node scripts/test-ilanlari.mjs ekle | sil");
  process.exit(1);
}
if (!existsSync(DB)) {
  console.error("data/ilanlar-db.json yok. Önce siteyi bir kez açın (ana sayfa), sonra tekrar deneyin.");
  process.exit(1);
}

const j = JSON.parse(readFileSync(DB, "utf-8"));

if (komut === "sil") {
  const once = j.ilanlar.length;
  j.ilanlar = j.ilanlar.filter((i) => !String(i.aciklama ?? "").startsWith(ISARET));
  writeFileSync(DB, JSON.stringify(j, null, 2));
  console.log(`${once - j.ilanlar.length} test ilanı silindi.`);
  process.exit(0);
}

const t = (id, ilce, mahalle, m2, fiyat, ek = {}) => ({
  id,
  il: "Tekirdağ",
  ilce,
  mahalle,
  ada: "9001",
  parsel: id.slice(3),
  m2,
  fiyat,
  nitelik: "Arsa",
  imar: "Konut imarlı",
  dogrulandi: false,
  aciklama: `${ISARET} Değerleme testi için eklendi, gerçek ilan değildir.`,
  fotograflar: [],
  eklenmeTarihi: new Date().toISOString(),
  ...ek,
});

const yeni = [
  t("tst1", "Çorlu", "Hatip", 280, 1600000),
  t("tst2", "Çorlu", "Hatip", 340, 2250000),
  t("tst3", "Çorlu", "Zafer", 400, 2200000, { kaks: "0.40", gabari: "9.50 m" }),
  t("tst4", "Çorlu", "Reşadiye", 260, 1500000, { kaks: "0.60" }),
  t("tst5", "Çerkezköy", "Kızılpınar", 300, 2700000),
  t("tst6", "Süleymanpaşa", "Gazi", 500, 3000000),
];

const var_ = new Set(j.ilanlar.map((i) => i.id));
const eklenecek = yeni.filter((i) => !var_.has(i.id));
j.ilanlar = [...eklenecek, ...j.ilanlar];
writeFileSync(DB, JSON.stringify(j, null, 2));
console.log(`${eklenecek.length} test ilanı eklendi.`);
