"use client";
import { useMemo } from "react";
import { getProviders, signIn, signOut, useSession } from "next-auth/react";

export type Kullanici = { ad: string; eposta: string; saglayici?: string };
export type Sonuc = { ok: true } | { ok: false; hata: string };
export type KayitGirdisi = {
  ad: string;
  eposta: string;
  telefon: string;
  sifre: string;
  kalici?: boolean;
  kurumsal?: { firma: string; yetkiBelgeNo?: string };
};

const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const hata = (h: string): Sonuc => ({ ok: false, hata: h });

export const epostaGecerli = (e: string): boolean => EPOSTA.test(e.trim().toLowerCase());
export const epostaKayitli = (_eposta: string): boolean => false;

type Yanit = { error?: string; code?: string } | undefined;
const kodu = (r: unknown): string | undefined => (r as Yanit)?.code;

export async function girisYap(eposta: string, sifre: string, _kalici?: boolean): Promise<Sonuc> {
  if (!eposta.trim() || !sifre) return hata("E-posta ve şifrenizi girin.");
  try {
    const r = await signIn("credentials", { eposta: eposta.trim().toLowerCase(), sifre, redirect: false });
    if (r?.error) {
      return hata(
        kodu(r) === "kilit"
          ? "Çok fazla hatalı deneme. 10 dakika sonra tekrar deneyin."
          : "E-posta veya şifre hatalı."
      );
    }
    return { ok: true };
  } catch {
    return hata("Giriş yapılamadı. Lütfen tekrar deneyin.");
  }
}

export async function kayitOl(g: KayitGirdisi): Promise<Sonuc> {
  const eposta = g.eposta.trim().toLowerCase();
  if (g.sifre.length < 8) return hata("Şifre en az 8 karakter olmalı.");
  try {
    const r = await fetch("/api/hesap/kayit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ad: g.ad, eposta, telefon: g.telefon, sifre: g.sifre, kurumsal: g.kurumsal }),
    });
    const d = (await r.json().catch(() => null)) as { hata?: string } | null;
    if (!r.ok) return hata(d?.hata ?? "Hesap oluşturulamadı.");
  } catch {
    return hata("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
  }
  return girisYap(eposta, g.sifre);
}

export async function demoGiris(_kalici?: boolean): Promise<Sonuc> {
  try {
    const r = await signIn("demo", { redirect: false });
    if (r?.error) {
      return hata(
        kodu(r) === "demo_kapali" ? "Demo hesap kapalı (.env.local içinde DEMO_HESAP=acik olmalı)." : "Demo girişi yapılamadı."
      );
    }
    return { ok: true };
  } catch {
    return hata("Demo girişi yapılamadı.");
  }
}

export async function sosyalGiris(saglayici: "google", _kalici?: boolean): Promise<Sonuc> {
  const p = await getProviders().catch(() => null);
  if (!p || !p.google) {
    return hata("Google girişi yapılandırılmamış. .env.local içindeki AUTH_GOOGLE_* değerlerini kontrol edin.");
  }
  await signIn("google", { callbackUrl: "/dogrulama" });
  return { ok: true };
}

export async function sifreSifirlamaIste(epostaHam: string): Promise<Sonuc> {
  if (!epostaGecerli(epostaHam)) return hata("Geçerli bir e-posta adresi girin.");
  await new Promise((r) => setTimeout(r, 700));
  return { ok: true };
}

export async function sifreGuncelle(epostaHam: string, yeniSifre: string): Promise<Sonuc> {
  if (!epostaGecerli(epostaHam)) return hata("Geçerli bir e-posta adresi girin.");
  if (yeniSifre.length < 8) return hata("Yeni şifre en az 8 karakter olmalı.");
  try {
    const r = await fetch("/api/hesap/sifre-guncelle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eposta: epostaHam.trim().toLowerCase(), yeniSifre }),
    });
    if (r.status === 404) {
      await new Promise((res) => setTimeout(res, 500));
      return { ok: true };
    }
    const d = (await r.json().catch(() => null)) as { hata?: string } | null;
    if (!r.ok) return hata(d?.hata ?? "Şifre güncellenemedi.");
    return { ok: true };
  } catch {
    return hata("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
  }
}

export async function cikis(): Promise<void> {
  await signOut({ redirect: false });
}

export function useOturum(): { kullanici: Kullanici | null; hazir: boolean; bekleyen2fa: boolean } {
  const { data, status } = useSession();
  const kullanici = useMemo<Kullanici | null>(() => {
    const u = data?.user;
    if (!u?.mfaOk) return null;
    return { ad: u.name ?? u.email ?? "Kullanıcı", eposta: u.email ?? "", saglayici: u.saglayici || undefined };
  }, [data]);
  return { kullanici, hazir: status !== "loading", bekleyen2fa: !!data?.user && !data.user.mfaOk };
}
