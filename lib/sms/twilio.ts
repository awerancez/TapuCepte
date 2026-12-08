import { SmsHatasi } from "@/lib/sms/hata";

export async function twilioGonder(telefon: string, mesaj: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  const servis = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (!sid || !token) throw new SmsHatasi("TWILIO_ACCOUNT_SID ve TWILIO_AUTH_TOKEN tanımlı olmalı.");
  if (!from && !servis) throw new SmsHatasi("TWILIO_FROM veya TWILIO_MESSAGING_SERVICE_SID tanımlı olmalı.");

  const govde = new URLSearchParams({ To: "+" + telefon, Body: mesaj });
  if (servis) govde.set("MessagingServiceSid", servis);
  else govde.set("From", from as string);

  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: govde,
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    const metin = (await r.text().catch(() => "")).slice(0, 200);
    console.error("[sms:twilio] HTTP", r.status, metin);
    throw new SmsHatasi("SMS gönderilemedi (Twilio).");
  }
}
