import { telefonGoster } from "@/lib/telefon";
import type { AcikIlan } from "@/lib/tipler";

export const OZELLIK_GRUPLARI: { ad: string; ogeler: string[] }[] = [
  { ad: "Altyapı", ogeler: ["Elektrik", "Su", "Doğalgaz", "Kanalizasyon", "Telefon", "Asfalt Yol"] },
  { ad: "Konum", ogeler: ["Anayola Yakın", "Toplu Ulaşıma Yakın", "Şehir Merkezine Yakın", "Okula Yakın", "Hastaneye Yakın"] },
  { ad: "Manzara", ogeler: ["Deniz", "Doğa", "Şehir", "Vadi", "Göl"] },
];

export const TUM_OZELLIKLER: string[] = OZELLIK_GRUPLARI.flatMap((g) => g.ogeler);

export type Ek = {
  kimden: string;
  takas: string;
  krediUygun: string;
  tapuDurumu: string;
  kaks: string;
  gabari: string;
  ozellikler: string[];
  firmaAdi: string;
  yetkiBelgeNo: string;
  isTel: string;
};

export const BOS_EK: Ek = {
  kimden: "", takas: "", krediUygun: "", tapuDurumu: "", kaks: "", gabari: "",
  ozellikler: [], firmaAdi: "", yetkiBelgeNo: "", isTel: "",
};

// Mevcut ilandan form durumunu üretir (düzenleme için)
export function ekOku(i: AcikIlan): Ek {
  return {
    kimden: i.kimden ?? "",
    takas: i.takas ?? "",
    krediUygun: i.krediUygun ?? "",
    tapuDurumu: i.tapuDurumu ?? "",
    kaks: i.kaks ?? "",
    gabari: i.gabari ?? "",
    ozellikler: i.ozellikler ?? [],
    firmaAdi: i.firmaAdi ?? "",
    yetkiBelgeNo: i.yetkiBelgeNo ?? "",
    isTel: i.isTel ? telefonGoster(i.isTel) : "",
  };
}

// Boş alanları göndermez (sunucu boş olanı "silinmiş" sayar)
export function ekGovde(e: Ek) {
  return {
    kimden: e.kimden || undefined,
    takas: e.takas || undefined,
    krediUygun: e.krediUygun || undefined,
    tapuDurumu: e.tapuDurumu.trim() || undefined,
    kaks: e.kaks.trim() || undefined,
    gabari: e.gabari.trim() || undefined,
    ozellikler: e.ozellikler,
    firmaAdi: e.firmaAdi.trim() || undefined,
    yetkiBelgeNo: e.yetkiBelgeNo.trim() || undefined,
    isTel: e.isTel.trim() || undefined,
  };
}
