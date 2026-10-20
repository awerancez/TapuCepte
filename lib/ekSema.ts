import { z } from "zod";
import { TUM_OZELLIKLER } from "@/lib/ek";
import { sabitTelefonNormalize } from "@/lib/telefon";

export const EkSema = z.object({
  kimden: z.enum(["Sahibinden", "Emlak Ofisinden"]).optional(),
  takas: z.enum(["Evet", "Hayır"]).optional(),
  krediUygun: z.enum(["Uygun", "Uygun Değil"]).optional(),
  tapuDurumu: z.string().trim().max(40).optional(),
  kaks: z.string().trim().max(12).optional(),
  gabari: z.string().trim().max(24).optional(),
  ozellikler: z.array(z.string().max(40)).max(40).optional(),
  firmaAdi: z.string().trim().max(80).optional(),
  yetkiBelgeNo: z.string().trim().max(30).optional(),
  isTel: z
    .string()
    .trim()
    .max(30)
    .optional()
    .refine((v) => !v || sabitTelefonNormalize(v) !== null, "Geçerli bir sabit telefon girin (ör. 0282 123 45 67)."),
});

export type EkVeri = z.infer<typeof EkSema>;

export function ekKaydet(d: EkVeri) {
  const izinli = new Set(TUM_OZELLIKLER);
  return {
    kimden: d.kimden,
    takas: d.takas,
    krediUygun: d.krediUygun,
    tapuDurumu: d.tapuDurumu || undefined,
    kaks: d.kaks || undefined,
    gabari: d.gabari || undefined,
    ozellikler: [...new Set((d.ozellikler ?? []).filter((o) => izinli.has(o)))],
    firmaAdi: d.firmaAdi || undefined,
    yetkiBelgeNo: d.yetkiBelgeNo || undefined,
    isTel: d.isTel ? sabitTelefonNormalize(d.isTel) ?? undefined : undefined,
  };
}
