import { NextResponse } from "next/server";
import { tumIlanlar, acik } from "@/lib/depo";
import type { AcikIlan, KartIlani } from "@/lib/tipler";

// Favoriler tarayıcıda durur; bu uç yalnızca o ilanların herkese açık kart verisini döndürür
const kart = (i: AcikIlan): KartIlani => ({
  id: i.id,
  il: i.il,
  ilce: i.ilce,
  mahalle: i.mahalle,
  ada: i.ada,
  parsel: i.parsel,
  m2: i.m2,
  fiyat: i.fiyat,
  nitelik: i.nitelik,
  imar: i.imar,
  dogrulandi: i.dogrulandi,
  fotograflar: i.fotograflar,
  merkez: i.merkez,
  ilanNo: i.ilanNo,
});

export async function POST(req: Request) {
  const govde = (await req.json().catch(() => null)) as { idler?: unknown } | null;
  const ham = govde?.idler;
  const idler = Array.isArray(ham)
    ? ham.filter((x): x is string => typeof x === "string" && x.length > 0 && x.length <= 40).slice(0, 200)
    : [];
  if (!idler.length) return NextResponse.json({ ilanlar: [] });
  const set = new Set(idler);
  const ilanlar = (await tumIlanlar()).filter((i) => set.has(i.id)).map((i) => kart(acik(i)));
  return NextResponse.json({ ilanlar });
}
