import { SmsHatasi } from "@/lib/sms/hata";

// Netgsm REST v2. Gövde alanlarını panel dokümanıyla (netgsm.com.tr/dokuman) bir kez karşılaştırın.
export async function netgsmGonder(telefon: string, mesaj: string): Promise<void> {
  const kod = process.env.NETGSM_USERCODE;
  const sifre = process.env.NETGSM_PASSWORD;
  const baslik = process.env.NETGSM_MSGHEADER;
  if (!kod || !sifre || !baslik) {
    throw new SmsHatasi("NETGSM_USERCODE, NETGSM_PASSWORD ve NETGSM_MSGHEADER tanımlı olmalı.");
  }
  const r = await fetch("https://api.netgsm.com.tr/sms/rest/v2/send", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${kod}:${sifre}`).toString("base64"),
      "Content-Type": "application/json",
    },
    // Netgsm numarayı başında 0/90 olmadan bekler (5XXXXXXXXX)
    body: JSON.stringify({ msgheader: baslik, messages: [{ msg: mesaj, no: telefon.slice(2) }], encoding: "TR" }),
    signal: AbortSignal.timeout(15000),
  });
  const j = (await r.json().catch(() => null)) as { code?: string; description?: string } | null;
  if (!r.ok || j?.code !== "00") {
    console.error("[sms:netgsm] HTTP", r.status, "kod:", j?.code, j?.description);
    throw new SmsHatasi("SMS gönderilemedi (Netgsm).");
  }
}
