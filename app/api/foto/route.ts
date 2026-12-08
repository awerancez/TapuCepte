import { dogrulanmisOturum, yetkisiz } from "@/lib/yetki";
import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { randomBytes } from "crypto";


const KLASOR = path.join(process.cwd(), "data", "uploads");
const MAX_BOYUT = 5 * 1024 * 1024;
const MAX_ADET = 8;

// Dosya türünü uzantıya değil, gerçek içeriğine bakarak anla
function tur(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

export async function POST(req: Request) {
  if (!(await dogrulanmisOturum())) return yetkisiz();
  try {
    const form = await req.formData();
    const dosyalar = form.getAll("dosyalar").filter((f): f is File => f instanceof File);
    if (!dosyalar.length) return NextResponse.json({ hata: "Dosya seçilmedi." }, { status: 400 });
    if (dosyalar.length > MAX_ADET) return NextResponse.json({ hata: `En fazla ${MAX_ADET} fotoğraf yüklenebilir.` }, { status: 400 });

    await fs.mkdir(KLASOR, { recursive: true });
    const urller: string[] = [];

    for (const f of dosyalar) {
      if (f.size > MAX_BOYUT) {
        return NextResponse.json({ hata: `"${f.name}" 5 MB'tan büyük.` }, { status: 413 });
      }
      const buf = Buffer.from(await f.arrayBuffer());
      const t = tur(buf);
      if (!t) {
        return NextResponse.json({ hata: `"${f.name}" geçerli bir JPG, PNG veya WebP değil.` }, { status: 415 });
      }
      const ad = randomBytes(8).toString("hex") + "." + t;
      await fs.writeFile(path.join(KLASOR, ad), buf);
      urller.push("/api/foto/" + ad);
    }
    return NextResponse.json({ urller });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ hata: "Fotoğraflar yüklenemedi." }, { status: 500 });
  }
}
