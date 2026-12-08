import { dogrulanmisOturum, yetkisiz } from "@/lib/yetki";
import { NextResponse } from "next/server";
import { z } from "zod";
import { acik, ilanBul, ilanGuncelle, ilanSil, yetimFotolariSil, yetkiVar } from "@/lib/depo";
import type { GenisIlan } from "@/lib/tipler";
import { fotoGecerli } from "@/lib/dogrula";
import { telefonNormalize } from "@/lib/telefon";
import { EkSema, ekKaydet } from "@/lib/ekSema";

// Şifre tahminini zorlaştırmak için: ilan başına 10 dakikada en fazla 5 hatalı deneme
const denemeler = new Map<string, { n: number; t: number }>();
const PENCERE = 10 * 60 * 1000;

function engelli(id: string): boolean {
  const k = denemeler.get(id);
  if (!k) return false;
  if (Date.now() - k.t > PENCERE) {
    denemeler.delete(id);
    return false;
  }
  return k.n >= 5;
}
function basarisiz(id: string) {
  const k = denemeler.get(id);
  if (!k || Date.now() - k.t > PENCERE) denemeler.set(id, { n: 1, t: Date.now() });
  else k.n += 1;
}

async function yetkiKontrol(id: string, sifre: string): Promise<{ ilan: GenisIlan } | { hata: NextResponse }> {
  const ilan = await ilanBul(id);
  if (!ilan) return { hata: NextResponse.json({ hata: "İlan bulunamadı." }, { status: 404 }) };
  if (engelli(id)) {
    return { hata: NextResponse.json({ hata: "Çok fazla hatalı deneme. 10 dakika sonra tekrar deneyin." }, { status: 429 }) };
  }
  if (!yetkiVar(ilan, sifre)) {
    basarisiz(id);
    const mesaj =
      ilan.sifreHash || process.env.ADMIN_KEY
        ? "Yönetim şifresi hatalı."
        : "Bu ilanın yönetim şifresi yok. .env.local dosyasına ADMIN_KEY ekleyip sunucuyu yeniden başlatın.";
    return { hata: NextResponse.json({ hata: mesaj }, { status: 403 }) };
  }
  denemeler.delete(id);
  return { ilan };
}

const Sema = z.object({
  ...EkSema.shape,
  sifre: z.string().min(1, "Yönetim şifresini girin."),
  m2: z.number().positive("m² 0'dan büyük olmalı").max(100_000_000),
  fiyat: z.number().positive("Fiyat 0'dan büyük olmalı").max(1_000_000_000_000),
  nitelik: z.string().trim().min(2).max(40),
  imar: z.string().trim().min(2).max(80),
  aciklama: z.string().trim().max(2000).optional(),
  sahipAdi: z.string().trim().max(80).optional(),
  telefon: z.string().trim().max(30).optional(),
  fotograflar: z.array(z.string().trim().refine(fotoGecerli, "Geçersiz fotoğraf adresi")).max(8).optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await dogrulanmisOturum())) return yetkisiz();
  try {
    const { id } = await params;
    const sonuc = Sema.safeParse(await req.json().catch(() => null));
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

    const k = await yetkiKontrol(id, d.sifre);
    if ("hata" in k) return k.hata;

    const guncel = await ilanGuncelle(id, (i) => ({
      ...i,
      m2: d.m2,
      fiyat: d.fiyat,
      nitelik: d.nitelik,
      imar: d.imar,
      aciklama: d.aciklama || undefined,
      ...ekKaydet(d),
      sahipAdi: d.sahipAdi || undefined,
      telefon,
      fotograflar: d.fotograflar ?? i.fotograflar ?? [],
      guncellemeTarihi: new Date().toISOString(),
    }));
    if (!guncel) return NextResponse.json({ hata: "İlan bulunamadı." }, { status: 404 });

    await yetimFotolariSil(guncel.eski.fotograflar ?? []);
    return NextResponse.json(acik(guncel.yeni));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: "İlan güncellenemedi." }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await dogrulanmisOturum())) return yetkisiz();
  try {
    const { id } = await params;
    const b = (await req.json().catch(() => null)) as { sifre?: unknown } | null;
    const sifre = typeof b?.sifre === "string" ? b.sifre : "";
    if (!sifre) return NextResponse.json({ hata: "Yönetim şifresini girin." }, { status: 400 });

    const k = await yetkiKontrol(id, sifre);
    if ("hata" in k) return k.hata;

    const silinen = await ilanSil(id);
    if (!silinen) return NextResponse.json({ hata: "İlan bulunamadı." }, { status: 404 });
    await yetimFotolariSil(silinen.fotograflar ?? []);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: "İlan kaldırılamadı." }, { status: 500 });
  }
}
