import { NextResponse } from "next/server";
import { parselSorgula, TkgmHata } from "@/lib/tkgm";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  try {
    const sonuc = await parselSorgula(
      {
        mahalleId: p.get("mahalleId") ?? undefined,
        il: p.get("il") ?? undefined,
        ilce: p.get("ilce") ?? undefined,
        mahalle: p.get("mahalle") ?? undefined,
      },
      p.get("ada") ?? "",
      p.get("parsel") ?? ""
    );
    return NextResponse.json(sonuc);
  } catch (e) {
    if (e instanceof TkgmHata) {
      const status = e.kod === "EKSIK" ? 400 : e.kod === "SERVIS" ? 502 : 404;
      return NextResponse.json({ hata: e.message, kod: e.kod, oneriler: e.oneriler }, { status });
    }
    console.error(e);
    return NextResponse.json({ hata: "Beklenmeyen bir hata oluştu." }, { status: 500 });
  }
}
