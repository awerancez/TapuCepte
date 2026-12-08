import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Birinci aşama + SMS doğrulaması tamamlanmış oturumu döndürür; yoksa null
export async function dogrulanmisOturum() {
  const o = await auth();
  return o?.user?.id && o.user.mfaOk ? o : null;
}

export const yetkisiz = () =>
  NextResponse.json(
    { hata: "Bu işlem için giriş yapmanız ve SMS doğrulamasını tamamlamanız gerekir." },
    { status: 401 }
  );
