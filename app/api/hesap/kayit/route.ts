import { NextResponse } from "next/server";
import { z } from "zod";
import { kullaniciOlustur, DEMO_EPOSTA } from "@/lib/kullaniciDepo";
import { telefonNormalize } from "@/lib/telefon";
import { engelSuresi, olayKaydet } from "@/lib/sinirla";

const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const Sema = z.object({
  ad: z
    .string()
    .trim()
    .min(3, "Adınızı ve soyadınızı birlikte yazın.")
    .max(80)
    .refine((v) => v.includes(" "), "Adınızı ve soyadınızı birlikte yazın (ör. Ahmet Yılmaz)."),
  eposta: z.string().trim().toLowerCase().max(120).regex(EPOSTA, "Geçerli bir e-posta adresi girin."),
  telefon: z.string().trim().max(30),
  sifre: z.string().min(8, "Şifre en az 8 karakter olmalı.").max(64, "Şifre en fazla 64 karakter olabilir."),
  kurumsal: z
    .object({ firma: z.string().trim().min(2, "Firma adını girin.").max(80), yetkiBelgeNo: z.string().trim().max(30).optional() })
    .optional(),
});

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "bilinmiyor").split(",")[0].trim();
  const anahtar = "kayit:" + ip;
  if (engelSuresi(anahtar, 10, 60 * 60 * 1000) > 0) {
    return NextResponse.json({ hata: "Çok fazla kayıt denemesi. Lütfen daha sonra tekrar deneyin." }, { status: 429 });
  }
  olayKaydet(anahtar, 60 * 60 * 1000);

  const sonuc = Sema.safeParse(await req.json().catch(() => null));
  if (!sonuc.success) {
    return NextResponse.json({ hata: sonuc.error.issues[0]?.message ?? "Geçersiz bilgi." }, { status: 400 });
  }
  const d = sonuc.data;
  const tel = telefonNormalize(d.telefon);
  if (!tel) return NextResponse.json({ hata: "Geçerli bir cep telefonu girin (ör. 0555 123 45 67)." }, { status: 400 });
  if (d.eposta === DEMO_EPOSTA) {
    return NextResponse.json({ hata: "Bu e-posta adresi demo hesaba ayrılmıştır." }, { status: 400 });
  }

  const k = await kullaniciOlustur({
    ad: d.ad.replace(/\s+/g, " "),
    eposta: d.eposta,
    telefon: tel,
    sifre: d.sifre,
    firma: d.kurumsal?.firma.replace(/\s+/g, " "),
    yetkiBelgeNo: d.kurumsal?.yetkiBelgeNo || undefined,
  });
  if (!k) return NextResponse.json({ hata: "Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin." }, { status: 409 });
  return NextResponse.json({ ok: true });
}
