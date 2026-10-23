import { ilListesi, ilceListesi, mahalleListesi, parselSorgula, TkgmHata, type ParselSonucu } from "@/lib/tkgm";

export type Oge = { id: string; text: string };
export type ParselYaniti = Partial<ParselSonucu> & { hata?: string; kod?: string; oneriler?: string[] };

type Girdi = { mahalleId?: string; il?: string; ilce?: string; mahalle?: string; ada: string; parsel: string };

async function sunucuListe(tip: string, id?: string): Promise<Oge[]> {
  const r = await fetch(`/api/idari?tip=${tip}${id ? "&id=" + encodeURIComponent(id) : ""}`);
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.hata || "Liste alınamadı");
  return d as Oge[];
}

// Önce tarayıcıdan (kullanıcının kendi internetinden), olmazsa sunucudan dener
export async function idariListe(tip: "il" | "ilce" | "mahalle", id?: string): Promise<Oge[]> {
  try {
    if (tip === "il") return await ilListesi();
    if (!id) throw new Error("id yok");
    return tip === "ilce" ? await ilceListesi(id) : await mahalleListesi(id);
  } catch {
    return sunucuListe(tip, id);
  }
}

export async function parselGetir(g: Girdi): Promise<{ ok: boolean; d: ParselYaniti }> {
  let tarayiciMesaj = "";
  try {
    const s = await parselSorgula(
      { mahalleId: g.mahalleId, il: g.il, ilce: g.ilce, mahalle: g.mahalle },
      g.ada,
      g.parsel
    );
    return { ok: true, d: s };
  } catch (e) {
    // "Parsel yok", "mahalle bulunamadı" gibi gerçek yanıtlar sunucuda tekrar denenmez
    if (e instanceof TkgmHata && e.kod !== "SERVIS") {
      return { ok: false, d: { hata: e.message, kod: e.kod, oneriler: e.oneriler } };
    }
    tarayiciMesaj = e instanceof Error ? e.message : "bilinmiyor";
  }

  try {
    const q = new URLSearchParams({ ada: g.ada, parsel: g.parsel });
    if (g.mahalleId) q.set("mahalleId", g.mahalleId);
    if (g.il) q.set("il", g.il);
    if (g.ilce) q.set("ilce", g.ilce);
    if (g.mahalle) q.set("mahalle", g.mahalle);
    const r = await fetch("/api/parsel?" + q.toString());
    const d = (await r.json().catch(() => null)) as ParselYaniti | null;
    if (r.ok && d) return { ok: true, d };
    const hata = d?.hata || "Sunucudan geçerli yanıt alınamadı.";
    return { ok: false, d: { ...(d ?? {}), hata: `${hata} Tarayıcıdan denenen bağlantı da başarısız oldu: ${tarayiciMesaj}` } };
  } catch {
    return { ok: false, d: { hata: `Sunucuya ulaşılamadı. Tarayıcıdan denenen bağlantı: ${tarayiciMesaj}` } };
  }
}
