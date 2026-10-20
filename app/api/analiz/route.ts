import { NextResponse } from "next/server";
import { ilanBul } from "@/lib/depo";
import { riskAnalizi } from "@/lib/analiz";

export async function POST(req: Request) {
  let id = "";
  try {
    const b = await req.json();
    id = typeof b?.id === "string" ? b.id : "";
  } catch {
    return NextResponse.json({ hata: "Geçersiz istek." }, { status: 400 });
  }
  if (!id) return NextResponse.json({ hata: "İlan numarası eksik." }, { status: 400 });

  try {
    const ilan = await ilanBul(id);
    if (!ilan) return NextResponse.json({ hata: "İlan bulunamadı." }, { status: 404 });
    return NextResponse.json(await riskAnalizi(ilan));
  } catch (e) {
    console.error("[analiz] hata:", e);
    return NextResponse.json({ hata: "Analiz üretilemedi. Terminaldeki hata mesajına bakın." }, { status: 500 });
  }
}
