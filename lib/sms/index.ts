import { SmsHatasi } from "@/lib/sms/hata";
import { mockGonder } from "@/lib/sms/mock";
import { twilioGonder } from "@/lib/sms/twilio";
import { netgsmGonder } from "@/lib/sms/netgsm";

export { SmsHatasi } from "@/lib/sms/hata";

export type SmsSaglayiciAdi = "mock" | "twilio" | "netgsm";

export function saglayiciAdi(): SmsSaglayiciAdi {
  const s = (process.env.SMS_SAGLAYICI ?? "mock").trim().toLowerCase();
  return s === "twilio" || s === "netgsm" ? s : "mock";
}

export const mockMu = () => saglayiciAdi() === "mock";

// telefon: 905551234567 biçiminde. Yeni bir sağlayıcı eklemek için buraya bir case eklemek yeterli.
export async function smsGonder(telefon: string, mesaj: string): Promise<void> {
  if (!/^905\d{9}$/.test(telefon)) throw new SmsHatasi("Geçersiz telefon numarası.");
  switch (saglayiciAdi()) {
    case "twilio":
      return twilioGonder(telefon, mesaj);
    case "netgsm":
      return netgsmGonder(telefon, mesaj);
    default:
      return mockGonder(telefon, mesaj);
  }
}
