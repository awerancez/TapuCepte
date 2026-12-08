import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { kodDogrula, otpDogrulandi } from "@/lib/otp";
import { telefonKaydet, telefonDogrulandiYap } from "@/lib/kullaniciDepo";

export async function POST(req: Request) {
  const o = await auth();
  if (!o?.user?.id) return NextResponse.json({ hata: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 });
  const { id: uid, sid } = o.user;

  const govde = (await req.json().catch(() => null)) as { kod?: unknown } | null;
  const kod = String(govde?.kod ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(kod)) return NextResponse.json({ hata: "6 haneli kodu eksiksiz girin." }, { status: 400 });

  if (o.user.mfaOk || otpDogrulandi(sid, uid)) return NextResponse.json({ ok: true });

  const s = kodDogrula(sid, uid, kod);
  switch (s.durum) {
    case "ok":
      if (s.yeniTelefon) await telefonKaydet(uid, s.hedef);
      else await telefonDogrulandiYap(uid);
      return NextResponse.json({ ok: true });
    case "hatali":
      return NextResponse.json({ hata: `Hatalı kod. Kalan deneme: ${s.kalan}`, kod: "hatali", kalan: s.kalan }, { status: 400 });
    case "sure":
      return NextResponse.json({ hata: "Kodun süresi doldu. Yeni kod isteyin.", kod: "sure" }, { status: 410 });
    case "limit":
      return NextResponse.json({ hata: "Çok fazla hatalı deneme. Yeni kod isteyin.", kod: "limit" }, { status: 429 });
    default:
      return NextResponse.json({ hata: "Önce doğrulama kodu isteyin.", kod: "yok" }, { status: 400 });
  }
}
