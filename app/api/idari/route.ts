import { NextResponse } from "next/server";
import { ilListesi, ilceListesi, mahalleListesi, TkgmHata } from "@/lib/tkgm";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const tip = p.get("tip");
  const id = p.get("id") ?? "";
  try {
    if (tip === "il") return NextResponse.json(await ilListesi());
    if (tip === "ilce" && id) return NextResponse.json(await ilceListesi(id));
    if (tip === "mahalle" && id) return NextResponse.json(await mahalleListesi(id));
    return NextResponse.json({ hata: "Geçersiz istek" }, { status: 400 });
  } catch (e) {
    if (e instanceof TkgmHata) return NextResponse.json({ hata: e.message }, { status: 502 });
    return NextResponse.json({ hata: "Liste alınamadı" }, { status: 500 });
  }
}
