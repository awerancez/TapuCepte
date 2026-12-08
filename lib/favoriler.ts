"use client";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useOturum } from "@/lib/oturum";

// Eski sürümdeki "Favorilere ekle" düğmesiyle aynı anahtar: önceki favoriler misafir listesi olarak korunur
const MISAFIR = "tapucepte:favoriler";
const OLAY = "tapucepte:favoriler-degisti";
const SINIR = 500;

const anahtarOlustur = (eposta?: string) => (eposta ? `${MISAFIR}:u:${eposta.trim().toLowerCase()}` : MISAFIR);

function oku(k: string): string {
  try {
    return localStorage.getItem(k) ?? "[]";
  } catch {
    return "[]";
  }
}

function ayristir(ham: string): string[] {
  try {
    const v = JSON.parse(ham);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function yaz(k: string, liste: string[]): boolean {
  try {
    localStorage.setItem(k, JSON.stringify(liste.slice(0, SINIR)));
    window.dispatchEvent(new Event(OLAY));
    return true;
  } catch {
    return false;
  }
}

function abone(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(OLAY, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(OLAY, cb);
  };
}
const sunucu = () => "[]";

export function useFavoriler() {
  const { kullanici, hazir } = useOturum();
  const anahtar = anahtarOlustur(kullanici?.eposta);
  const ham = useSyncExternalStore(abone, () => oku(anahtar), sunucu);
  const idler = useMemo(() => ayristir(ham), [ham]);

  const degistir = useCallback(
    (id: string) => {
      if (!hazir) return; // oturum yüklenirken yanlış listeye yazmayalım
      const simdi = ayristir(oku(anahtar));
      yaz(anahtar, simdi.includes(id) ? simdi.filter((x) => x !== id) : [id, ...simdi]);
    },
    [anahtar, hazir]
  );

  const kaldirCoklu = useCallback(
    (hedef: string[]) => {
      if (!hazir) return;
      yaz(anahtar, ayristir(oku(anahtar)).filter((x) => !hedef.includes(x)));
    },
    [anahtar, hazir]
  );

  const favoriMi = useCallback((id: string) => idler.includes(id), [idler]);

  return { idler, sayi: idler.length, favoriMi, degistir, kaldirCoklu, hazir };
}

// Giriş yapılınca misafirken eklenen favoriler hesabın listesine aktarılır (Providers içinde bir kez bağlanır)
export function FavoriGecis() {
  const { kullanici } = useOturum();
  const eposta = kullanici?.eposta;
  useEffect(() => {
    if (!eposta) return;
    const misafir = ayristir(oku(MISAFIR));
    if (!misafir.length) return;
    const k = anahtarOlustur(eposta);
    const mevcut = ayristir(oku(k));
    const birlesik = [...mevcut, ...misafir.filter((x) => !mevcut.includes(x))];
    if (yaz(k, birlesik)) yaz(MISAFIR, []);
  }, [eposta]);
  return null;
}
