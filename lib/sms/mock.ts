import { SmsHatasi } from "@/lib/sms/hata";

export async function mockGonder(telefon: string, mesaj: string): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new SmsHatasi("SMS sağlayıcısı yapılandırılmamış (SMS_SAGLAYICI=twilio veya netgsm). Test modu üretimde kullanılamaz.");
  }
  console.log(`\n[SMS TEST MODU] +${telefon}\n  ${mesaj}\n`);
}
