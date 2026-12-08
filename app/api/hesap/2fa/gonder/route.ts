import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { kullaniciBul } from "@/lib/kullaniciDepo";
import { kodHazirla, kodGeriAl, otpDogrulandi } from "@/lib/otp";
import { smsGonder, SmsHatasi, mockMu } from "@/lib/sms";
import { telefonNormalize, telefonMaske } from "@/lib/telefon";
import { engelSuresi, olayKaydet } from "@/lib/sinirla";

const SAAT = 60 * 60 * 1000;

export async function POST(req: Request) {
  const o = await auth();
  if (!o?.user?.id) return NextResponse.json({ hata: "Oturum bulunamadı. Lütfen tekrar giriş yapın." }, { status: 401 });
  const { id: uid, sid } = o.user;
  if (o.user.mfaOk || otpDogrulandi(sid, uid)) return NextResponse.json({ zaten: true });

  const k = await kullaniciBul(uid);
  if (!k) return NextResponse.json({ hata: "Hesap bulunamadı." }, { status: 401 });

  // Kayıtlı numara varsa kod oraya gider. Yoksa (Google/Apple) kullanıcı numarasını girer ve
  // numara ancak kodu doğrulayınca hesaba kaydedilir. Kayıtlı numara bu aşamada değiştirilemez.
  let hedef = k.telefon;
  let yeni = false;
  if (!hedef) {
    const govde = (await req.json().catch(() => null)) as { telefon?: unknown } | null;
    const t = telefonNormalize(String(govde?.telefon ?? ""));
    if (!t) return NextResponse.json({ hata: "Geçerli bir cep telefonu girin (ör. 0555 123 45 67)." }, { status: 400 });
    hedef = t;
    yeni = true;
  }

  // SMS maliyeti ve kötüye kullanım için kullanıcı başına saatlik üst sınır
  const anahtar = "sms:" + uid;
  const bekle = engelSuresi(anahtar, 10, SAAT);
  if (bekle > 0) {
    return NextResponse.json({ hata: "Çok fazla kod istediniz. Lütfen daha sonra tekrar deneyin.", bekleSn: bekle }, { status: 429 });
  }

  const h = kodHazirla(sid, uid, hedef, yeni);
  if (!h.ok) {
    const mesaj =
      h.sebep === "bekle"
        ? `Yeni kod için ${h.bekleSn} saniye bekleyin.`
        : "Kısa sürede çok fazla kod istediniz. Lütfen biraz bekleyin.";
    return NextResponse.json({ hata: mesaj, bekleSn: h.bekleSn }, { status: 429 });
  }
  olayKaydet(anahtar, SAAT);

  try {
    // Mesaj bilerek ASCII: tüm sağlayıcılarda tek SMS parçası olarak gider
    await smsGonder(hedef, `TapuCepte dogrulama kodunuz: ${h.kod}. 3 dakika gecerlidir. Kimseyle paylasmayin.`);
  } catch (e) {
    kodGeriAl(sid);
    console.error("[2fa] SMS gönderilemedi:", e instanceof Error ? e.message : e);
    const goster = e instanceof SmsHatasi && process.env.NODE_ENV !== "production";
    return NextResponse.json(
      { hata: goster ? (e as Error).message : "SMS gönderilemedi. Lütfen tekrar deneyin." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    maske: telefonMaske(hedef),
    sure: h.sure,
    yenidenSn: h.yenidenSn,
    ...(mockMu() && process.env.NODE_ENV !== "production" ? { devKod: h.kod } : {}),
  });
}
