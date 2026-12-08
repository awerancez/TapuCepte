import type { Ilan } from "@/data/ilanlar";

export type GenisIlan = Ilan & {
  ilanNo?: string;
  mahalleId?: string;
  tkgmAlan?: number | null;
  tkgmNitelik?: string | null;
  dogrulandi?: boolean;
  eklenmeTarihi?: string;
  guncellemeTarihi?: string;
  fotograflar?: string[];
  merkez?: { lat: number; lon: number } | null;
  aciklama?: string;
  sahipAdi?: string;
  telefon?: string; // 905551234567 biçiminde
  kimden?: "Sahibinden" | "Emlak Ofisinden";
  takas?: "Evet" | "Hayır";
  krediUygun?: "Uygun" | "Uygun Değil";
  tapuDurumu?: string;
  kaks?: string;
  gabari?: string;
  ozellikler?: string[];
  firmaAdi?: string;
  yetkiBelgeNo?: string;
  isTel?: string; // 902821234567 biçiminde
  sifreHash?: string; // asla istemciye gönderilmez
};

export type AcikIlan = Omit<GenisIlan, "sifreHash">;

// Kart görünümü için gereken (herkese açık) alanlar
export type KartIlani = Pick<
  AcikIlan,
  "id" | "il" | "ilce" | "mahalle" | "ada" | "parsel" | "m2" | "fiyat" | "nitelik" | "imar" | "dogrulandi" | "fotograflar" | "merkez" | "ilanNo"
>;
