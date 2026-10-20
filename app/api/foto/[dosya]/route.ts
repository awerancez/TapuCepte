import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";


const KLASOR = path.join(process.cwd(), "data", "uploads");
const TURLER: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ dosya: string }> }) {
  const { dosya } = await params;
  const m = /^[a-f0-9]{16}\.(jpg|png|webp)$/.exec(dosya);
  if (!m) return new NextResponse("Bulunamadı", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(KLASOR, dosya));
    return new NextResponse(new Uint8Array(buf), {
      headers: { "Content-Type": TURLER[m[1]], "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new NextResponse("Bulunamadı", { status: 404 });
  }
}
