import { Ilan } from "@/data/ilanlar";
import { fiyatAnalizi } from "@/lib/fiyat";
import { norm } from "@/lib/metin";

export type Seviye = "düşük" | "orta" | "yüksek" | "belirsiz";
export type Risk = { kategori: string; seviye: Seviye; gerekce: string; kaynak: string };
export type RiskSonucu = {
  genelSeviye: Seviye;
  ozet: string;
  riskler: Risk[];
  yontem: "kural" | "yapay-zeka";
  uyari?: string;
};

const SEVIYELER: Seviye[] = ["düşük", "orta", "yüksek", "belirsiz"];

/* ---------- Kural tabanlı analiz (anahtar gerektirmez, hiç hata vermez) ---------- */

export function kuralTabanli(ilan: Ilan): RiskSonucu {
  const f = fiyatAnalizi(ilan);
  const riskler: Risk[] = [];

  if (!f.yeterliVeri || f.sapmaYuzde === null) {
    riskler.push({
      kategori: "Fiyat",
      seviye: "belirsiz",
      gerekce: "Yeterli emsal olmadığı için fiyat değerlendirilemedi.",
      kaynak: "Emsal sayısı: " + f.emsalSayisi,
    });
  } else {
    const s = f.sapmaYuzde;
    let seviye: Seviye = "düşük";
    let gerekce = `İlan, emsal medyanına göre %${s} sapma gösteriyor, makul aralıkta.`;
    if (s > 20) {
      seviye = "yüksek";
      gerekce = `İlan m² fiyatı emsal medyanından %${s} pahalı.`;
    } else if (s > 10) {
      seviye = "orta";
      gerekce = `İlan m² fiyatı emsal medyanından %${s} pahalı.`;
    } else if (s < -25) {
      seviye = "orta";
      gerekce = `İlan emsallerden %${Math.abs(s)} ucuz. Aşırı düşük fiyat, tapu veya kısıt sorunu olabilir, araştırın.`;
    }
    riskler.push({
      kategori: "Fiyat",
      seviye,
      gerekce,
      kaynak: `İlan ${f.ilanBirimFiyat} TL/m², emsal medyanı ${f.medyanBirimFiyat} TL/m²`,
    });
  }

  riskler.push({
    kategori: "Emsal veri yeterliliği",
    seviye: f.emsalSayisi >= 3 ? "düşük" : f.emsalSayisi > 0 ? "orta" : "yüksek",
    gerekce:
      f.emsalSayisi >= 3
        ? `${f.emsalSayisi} emsal ile karşılaştırma yapıldı.`
        : `Sadece ${f.emsalSayisi} emsal var, sonuçlara güvenilmemeli.`,
    kaynak: "Emsal veritabanı (test verisi)",
  });

  const imarsiz = norm(ilan.imar).includes("imarsiz");
  riskler.push({
    kategori: "İmar ve nitelik",
    seviye: imarsiz ? "orta" : "belirsiz",
    gerekce: imarsiz
      ? "Parsel imarsız tarım arazisi görünüyor. Yapılaşma ve amaç dışı kullanım sınırlıdır. İmar durumunu belediyeden doğrulayın."
      : "İmar durumu ilan sahibinin beyanı, doğrulanmadı. Belediyeden imar durumu belgesi alın.",
    kaynak: "İlan beyanı: " + ilan.imar,
  });

  riskler.push({
    kategori: "Resmi kısıtlar (orman/mera/SİT/kamulaştırma)",
    seviye: "belirsiz",
    gerekce: "Bu veri kaynağı henüz bağlı değil. İlgili kurumlardan doğrulanmalı.",
    kaynak: "Veri yok",
  });

  riskler.push({
    kategori: "Tapu ve takyidat",
    seviye: "belirsiz",
    gerekce: "İpotek, haciz, şerh gibi kayıtlar kontrol edilmedi. Tapu kaydını mutlaka inceleyin.",
    kaynak: "Veri yok",
  });

  const hepsi = riskler.map((r) => r.seviye);
  let genel: Seviye = "düşük";
  if (hepsi.includes("yüksek")) genel = "yüksek";
  else if (hepsi.includes("orta")) genel = "orta";
  else if (riskler[0].seviye === "belirsiz") genel = "belirsiz";

  const belirsiz = hepsi.filter((h) => h === "belirsiz").length;
  return {
    genelSeviye: genel,
    ozet: `Kural tabanlı ön değerlendirme. ${belirsiz} başlıkta veri olmadığı için doğrulama gerekiyor.`,
    riskler,
    yontem: "kural",
  };
}

/* ---------- Claude ile analiz (isteğe bağlı; SDK gerektirmez) ---------- */

const SISTEM = `Sen bir arsa/tarla ilanı ön değerlendirme asistanısın.
KURALLAR:
- Sadece sana verilen VERİ bölümündeki bilgilere dayan. Rakam, emsal, imar veya hukuki durum UYDURMA.
- Verilmeyen bir konuda (imar planı, orman/mera/SİT, kamulaştırma, yol, taşkın, tapu takyidatı) seviye "belirsiz" olsun ve gerekçede bunun resmi kurumdan doğrulanması gerektiğini yaz.
- Emsal sayısı 3'ten azsa fiyat riskini "belirsiz" işaretle.
- Kısa, sade Türkçe yaz. Yatırım tavsiyesi verme, "al" ya da "alma" deme.
- SADECE geçerli JSON döndür, başka metin ve markdown yok.
JSON şeması:
{"genelSeviye":"düşük|orta|yüksek|belirsiz","ozet":"2 cümle","riskler":[{"kategori":"...","seviye":"düşük|orta|yüksek|belirsiz","gerekce":"...","kaynak":"VERİ'deki hangi bilgi ya da 'Veri yok'"}]}
Şu kategorileri mutlaka ekle: "Fiyat", "Emsal veri yeterliliği", "İmar ve nitelik", "Resmi kısıtlar (orman/mera/SİT/kamulaştırma)", "Tapu ve takyidat".`;

function gecerliMi(x: unknown): x is Omit<RiskSonucu, "yontem" | "uyari"> {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (!SEVIYELER.includes(o.genelSeviye as Seviye) || typeof o.ozet !== "string") return false;
  if (!Array.isArray(o.riskler) || o.riskler.length === 0) return false;
  return o.riskler.every((r) => {
    const k = r as Record<string, unknown>;
    return (
      typeof k.kategori === "string" &&
      SEVIYELER.includes(k.seviye as Seviye) &&
      typeof k.gerekce === "string" &&
      typeof k.kaynak === "string"
    );
  });
}

async function claudeAnalizi(ilan: Ilan, apiKey: string): Promise<RiskSonucu> {
  const f = fiyatAnalizi(ilan);
  const veri = {
    ilan: {
      konum: `${ilan.il} / ${ilan.ilce} / ${ilan.mahalle}`,
      adaParsel: `${ilan.ada}/${ilan.parsel}`,
      m2: ilan.m2,
      istenenFiyatTL: ilan.fiyat,
      nitelik: ilan.nitelik,
      imarBeyani: ilan.imar + " (ilan sahibinin beyanı, doğrulanmadı)",
    },
    fiyatHesabi: {
      emsalSayisi: f.emsalSayisi,
      ilanBirimFiyatTL: f.ilanBirimFiyat,
      emsalMedyanBirimFiyatTL: f.medyanBirimFiyat,
      emsalOrtalamaBirimFiyatTL: f.ortalamaBirimFiyat,
      ilaninMedyandanSapmasiYuzde: f.sapmaYuzde,
    },
    emsaller: f.emsaller.map((e) => ({ tarih: e.tarih, m2: e.m2, fiyatTL: e.fiyat, birimFiyatTL: e.birimFiyat })),
  };

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5-5",
      max_tokens: 1500,
      system: SISTEM,
      messages: [{ role: "user", content: "VERİ:\n" + JSON.stringify(veri, null, 2) }],
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = (await res.json()) as { content?: { type: string; text?: string }[] };
  const metin = (j.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
  const bas = metin.indexOf("{");
  const son = metin.lastIndexOf("}");
  if (bas < 0 || son <= bas) throw new Error("JSON bulunamadı");
  const ayrisan = JSON.parse(metin.slice(bas, son + 1));
  if (!gecerliMi(ayrisan)) throw new Error("Beklenmeyen çıktı biçimi");
  return { ...ayrisan, yontem: "yapay-zeka" };
}

function nedenYaz(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) return "zaman aşımı";
  if (m.includes("401") || m.includes("403")) return "API anahtarı geçersiz";
  if (m.includes("429")) return "istek limiti aşıldı";
  if (m.includes("400") || m.includes("402")) return "kredi yetersiz ya da istek reddedildi";
  if (m.includes("HTTP 5") || m.includes("529")) return "servis geçici olarak yanıt vermiyor";
  return "beklenmeyen yanıt";
}

/* ---------- Dışarı açılan fonksiyon: hiçbir durumda hata fırlatmaz ---------- */

export async function riskAnalizi(ilan: Ilan): Promise<RiskSonucu> {
  const kural = kuralTabanli(ilan);
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) return kural; // anahtar yok: normal kural tabanlı mod

  try {
    return await claudeAnalizi(ilan, key);
  } catch (e) {
    console.error("[analiz] Claude kullanılamadı:", e instanceof Error ? e.message : e);
    return {
      ...kural,
      uyari: `Yapay zeka analizi alınamadı (${nedenYaz(e)}). Kural tabanlı yedek analiz gösteriliyor.`,
    };
  }
}
