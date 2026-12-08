import { dogrulanmisOturum, yetkisiz } from "@/lib/yetki";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ilanKaydet, sifreHashle } from "@/lib/depo";
import type { GenisIlan } from "@/lib/tipler";
import { parselSorgula, TkgmHata } from "@/lib/tkgm";
import { titleTr } from "@/lib/metin";
import { fotoGecerli } from "@/lib/dogrula";
import { telefonNormalize } from "@/lib/telefon";
import { EkSema, ekKaydet } from "@/lib/ekSema";

const Sema = z.object({
  ...EkSema.shape,
  il: z.string().trim().min(2),
  ilce: z.string().trim().min(2),
  mahalle: z.string().trim().min(2),
  mahalleId: z.string().trim().optional(),
  ada: z.string().trim().regex(/^\d+$/, "Ada sadece rakam olmalı"),
  parsel: z.string().trim().regex(/^\d+$/, "Parsel sadece rakam olmalı"),
  m2: z.number().positive("m² 0'dan büyük olmalı").max(100_000_000),
  fiyat: z.number().positive("Fiyat 0'dan büyük olmalı").max(1_000_000_000_000),
  nitelik: z.string().trim().min(2).max(40),
  imar: z.string().trim().min(2).max(80),
  dogrulamasiz: z.boolean().optional(),
  tarayiciDogrulama: z
    .object({
      alan: z.number().nullable(),
      nitelik: z.string().nullable(),
      merkez: z.object({ lat: z.number(), lon: z.number() }).nullable(),
    })
    .optional(),
  fotograflar: z.array(z.string().trim().refine(fotoGecerli, "Geçersiz fotoğraf adresi")).max(8).optional(),
  sahipAdi: z.string().trim().max(80).optional(),
  telefon: z.string().trim().max(30).optional(),
  aciklama: z.string().trim().max(2000).optional(),
  yonetimSifresi: z.string().min(4, "Yönetim şifresi en az 4 karakter olmalı").max(64),
});

export async function POST(req: Request) {
  if (!(await dogrulanmisOturum())) return yetkisiz();
  try {
    const sonuc = Sema.safeParse(await req.json());
    if (!sonuc.success) {
      return NextResponse.json({ hata: sonuc.error.issues[0]?.message ?? "Geçersiz bilgi" }, { status: 400 });
    }
    const d = sonuc.data;

    let telefon: string | undefined;
    if (d.telefon) {
      const t = telefonNormalize(d.telefon);
      if (!t) return NextResponse.json({ hata: "Geçerli bir cep telefonu girin (ör. 0555 123 45 67)." }, { status: 400 });
      telefon = t;
    }

    let tkgmAlan: number | null = null;
    let tkgmNitelik: string | null = null;
    let merkez: { lat: number; lon: number } | null = null;
    let dogrulandi = false;

    if (!d.dogrulamasiz && d.tarayiciDogrulama) {
      // Kullanıcının tarayıcısında yapılan TKGM doğrulaması kabul edilir
      tkgmAlan = d.tarayiciDogrulama.alan;
      tkgmNitelik = d.tarayiciDogrulama.nitelik;
      merkez = d.tarayiciDogrulama.merkez;
      dogrulandi = true;
    } else if (!d.dogrulamasiz) {
      if (!d.mahalleId) {
        return NextResponse.json({ hata: "Doğrulama için il/ilçe/mahalle seçilmeli." }, { status: 422 });
      }
      try {
        const p = await parselSorgula({ mahalleId: d.mahalleId }, d.ada, d.parsel);
        tkgmAlan = p.ozellikler.alan;
        tkgmNitelik = p.ozellikler.nitelik;
        merkez = p.merkez;
        dogrulandi = true;
      } catch (e) {
        if (e instanceof TkgmHata) return NextResponse.json({ hata: e.message }, { status: 422 });
        throw e;
      }
    }

    const simdi = new Date().toISOString();
    const ilan: GenisIlan = {
      id: "u" + Date.now().toString(36),
      il: titleTr(d.il),
      ilce: titleTr(d.ilce),
      mahalle: titleTr(d.mahalle),
      ada: d.ada,
      parsel: d.parsel,
      m2: d.m2,
      fiyat: d.fiyat,
      nitelik: d.nitelik,
      imar: d.imar,
      mahalleId: d.mahalleId,
      tkgmAlan,
      tkgmNitelik,
      merkez,
      dogrulandi,
      fotograflar: d.fotograflar ?? [],
      sahipAdi: d.sahipAdi || undefined,
      telefon,
      aciklama: d.aciklama || undefined,
      ...ekKaydet(d),
      sifreHash: sifreHashle(d.yonetimSifresi),
      eklenmeTarihi: simdi,
    };
    await ilanKaydet(ilan);
    return NextResponse.json({ id: ilan.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: "İlan kaydedilemedi." }, { status: 500 });
  }
}
