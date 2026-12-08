"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { norm } from "@/lib/metin";
import FormatliSayiInput from "@/components/FormatliSayiInput";
import { idariListe } from "@/lib/tkgmIstemci";
import { Filtre, BOS_FILTRE, IMAR_FILTRELERI, filtreQuery, sayiCevir } from "@/lib/filtre";

type Oge = { id: string; text: string };

const girdi =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500";
const etiket = "block text-xs font-bold text-slate-600 mb-1";

async function getListe(url: string): Promise<Oge[]> {
  const p = new URL(url, "http://x").searchParams;
  return idariListe(p.get("tip") as "il" | "ilce" | "mahalle", p.get("id") ?? undefined);
}

const bul = (liste: Oge[], ad: string) => {
  const n = norm(ad);
  return n ? liste.find((o) => norm(o.text) === n) : undefined;
};

type MetinAlani = "il" | "ilce" | "mahalle" | "minFiyat" | "maxFiyat" | "minM2" | "maxM2";

export default function IlanAra({ baslangic }: { baslangic: Filtre }) {
  const router = useRouter();
  const [acik, setAcik] = useState(false);
  const [hizli, setHizli] = useState(baslangic.q);
  const [f, setF] = useState<Filtre>(baslangic);
  const [iller, setIller] = useState<Oge[]>([]);
  const [ilceler, setIlceler] = useState<Oge[]>([]);
  const [mahalleler, setMahalleler] = useState<Oge[]>([]);
  const [mahAra, setMahAra] = useState("");
  const [manuel, setManuel] = useState(false);
  const [yuk, setYuk] = useState(false);
  const [mesaj, setMesaj] = useState("");

  const guncelle = (k: MetinAlani, v: string) => setF((p) => ({ ...p, [k]: v }));
  const imarToggle = (k: string) =>
    setF((p) => ({ ...p, imar: p.imar.includes(k) ? p.imar.filter((x) => x !== k) : [...p.imar, k] }));

  function hizliAra(e: React.FormEvent) {
    e.preventDefault();
    const qs = filtreQuery({ ...baslangic, q: hizli.trim() });
    router.push("/" + (qs ? "?" + qs : ""));
  }

  async function ac() {
    setF(baslangic);
    setMesaj("");
    setAcik(true);
    if (iller.length || manuel) return;
    setYuk(true);
    try {
      const il = await getListe("/api/idari?tip=il");
      setIller(il);
      const ilO = bul(il, baslangic.il);
      if (ilO) {
        const ilce = await getListe("/api/idari?tip=ilce&id=" + ilO.id);
        setIlceler(ilce);
        const ilceO = bul(ilce, baslangic.ilce);
        let mahAd = "";
        if (ilceO) {
          const mah = await getListe("/api/idari?tip=mahalle&id=" + ilceO.id);
          setMahalleler(mah);
          mahAd = bul(mah, baslangic.mahalle)?.text ?? "";
        }
        setF((p) => ({ ...p, il: ilO.text, ilce: ilceO?.text ?? "", mahalle: mahAd }));
      }
    } catch {
      setManuel(true);
      setMesaj("TKGM listesi alınamadı. İl, ilçe ve mahalle adını elle yazabilirsiniz.");
    } finally {
      setYuk(false);
    }
  }

  async function ilSec(ad: string) {
    setF((p) => ({ ...p, il: ad, ilce: "", mahalle: "" }));
    setIlceler([]);
    setMahalleler([]);
    setMahAra("");
    const o = iller.find((x) => x.text === ad);
    if (!o) return;
    try {
      setIlceler(await getListe("/api/idari?tip=ilce&id=" + o.id));
    } catch {
      setMesaj("İlçe listesi alınamadı.");
    }
  }

  async function ilceSec(ad: string) {
    setF((p) => ({ ...p, ilce: ad, mahalle: "" }));
    setMahalleler([]);
    setMahAra("");
    const o = ilceler.find((x) => x.text === ad);
    if (!o) return;
    try {
      setMahalleler(await getListe("/api/idari?tip=mahalle&id=" + o.id));
    } catch {
      setMesaj("Mahalle listesi alınamadı.");
    }
  }

  function ara() {
    const a = sayiCevir(f.minFiyat), b = sayiCevir(f.maxFiyat);
    const c = sayiCevir(f.minM2), d = sayiCevir(f.maxM2);
    if (a !== null && b !== null && a > b) return setMesaj("Minimum fiyat, maksimum fiyattan büyük olamaz.");
    if (c !== null && d !== null && c > d) return setMesaj("Minimum alan, maksimum alandan büyük olamaz.");
    const qs = filtreQuery({ ...f, q: baslangic.q });
    setAcik(false);
    router.push("/" + (qs ? "?" + qs : ""));
  }

  function temizle() {
    setF({ ...BOS_FILTRE });
    setHizli("");
    setAcik(false);
    router.push("/");
  }

  const gorunenMahalleler = mahAra.trim()
    ? mahalleler.filter((m) => norm(m.text).includes(norm(mahAra)))
    : mahalleler;

  return (
    <>
      <div className="order-last w-full lg:order-none lg:w-auto lg:flex-1 lg:max-w-2xl flex items-center gap-4">
        <form onSubmit={hizliAra} className="relative flex-1">
          <input
            value={hizli}
            onChange={(e) => setHizli(e.target.value)}
            placeholder="Kelime, ilan no ile ara..."
            className="w-full rounded-lg bg-white text-slate-900 placeholder-slate-400 pl-4 pr-12 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <button
            type="submit"
            aria-label="Ara"
            className="absolute right-1 top-1 bottom-1 w-10 rounded-md bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </button>
        </form>
        <button
          type="button"
          onClick={ac}
          className="text-sm font-semibold text-sky-300 hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
        >
          Detaylı Arama
        </button>
      </div>

      {acik && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setAcik(false)}>
          <div
            className="bg-white text-slate-900 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-extrabold">İlan Ara</h2>
                <p className="text-xs text-slate-500">Boş bıraktığınız alanlar filtreye dahil edilmez.</p>
              </div>
              <button onClick={() => setAcik(false)} className="w-9 h-9 rounded-full bg-slate-100 font-bold" aria-label="Kapat">✕</button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 grid gap-3 sm:grid-cols-3">
              {manuel ? (
                <>
                  <div>
                    <label className={etiket}>İL</label>
                    <input className={girdi} value={f.il} onChange={(e) => guncelle("il", e.target.value)} placeholder="ör. Tekirdağ" />
                  </div>
                  <div>
                    <label className={etiket}>İLÇE</label>
                    <input className={girdi} value={f.ilce} onChange={(e) => guncelle("ilce", e.target.value)} placeholder="ör. Çorlu" />
                  </div>
                  <div>
                    <label className={etiket}>MAHALLE</label>
                    <input className={girdi} value={f.mahalle} onChange={(e) => guncelle("mahalle", e.target.value)} placeholder="ör. Hatip" />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className={etiket}>İL</label>
                    <select className={girdi} value={f.il} onChange={(e) => ilSec(e.target.value)}>
                      <option value="">{yuk ? "Yükleniyor..." : "Tümü"}</option>
                      {iller.map((o) => <option key={o.id} value={o.text}>{o.text}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={etiket}>İLÇE</label>
                    <select className={girdi} value={f.ilce} disabled={!ilceler.length} onChange={(e) => ilceSec(e.target.value)}>
                      <option value="">Tümü</option>
                      {ilceler.map((o) => <option key={o.id} value={o.text}>{o.text}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={etiket}>MAHALLE / KÖY</label>
                    <select className={girdi} value={f.mahalle} disabled={!mahalleler.length} onChange={(e) => guncelle("mahalle", e.target.value)}>
                      <option value="">Tümü</option>
                      {gorunenMahalleler.map((o) => <option key={o.id} value={o.text}>{o.text}</option>)}
                    </select>
                  </div>
                  {mahalleler.length > 12 && (
                    <div className="sm:col-span-3">
                      <input
                        className={girdi}
                        placeholder="Mahalle ara (Türkçe karakter fark etmez)"
                        value={mahAra}
                        onChange={(e) => setMahAra(e.target.value)}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 mt-4">
              <div>
                <label className={etiket}>BÜTÇE (TL)</label>
                <div className="flex items-center gap-2">
                  <FormatliSayiInput className={girdi} ondalik={0} placeholder="Min" value={f.minFiyat} onChange={(v) => guncelle("minFiyat", v)} />
                  <span className="text-slate-400">–</span>
                  <FormatliSayiInput className={girdi} ondalik={0} placeholder="Maks" value={f.maxFiyat} onChange={(v) => guncelle("maxFiyat", v)} />
                </div>
              </div>
              <div>
                <label className={etiket}>ALAN (m²)</label>
                <div className="flex items-center gap-2">
                  <FormatliSayiInput className={girdi} ondalik={2} placeholder="Min" value={f.minM2} onChange={(v) => guncelle("minM2", v)} />
                  <span className="text-slate-400">–</span>
                  <FormatliSayiInput className={girdi} ondalik={2} placeholder="Maks" value={f.maxM2} onChange={(v) => guncelle("maxM2", v)} />
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className={etiket}>İMAR DURUMU</label>
              <div className="flex flex-wrap gap-2">
                {IMAR_FILTRELERI.map((x) => {
                  const secili = f.imar.includes(x.kod);
                  return (
                    <button
                      key={x.kod}
                      type="button"
                      onClick={() => imarToggle(x.kod)}
                      className={
                        "px-3 py-2 rounded-xl text-sm font-semibold border " +
                        (secili ? "bg-emerald-600 text-white border-emerald-600" : "bg-white text-slate-700 border-slate-300")
                      }
                    >
                      {x.ad}
                    </button>
                  );
                })}
              </div>
            </div>

            {mesaj && (
              <p className="mt-4 text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3">{mesaj}</p>
            )}

            <div className="flex gap-3 mt-5">
              <button type="button" onClick={temizle} className="px-4 py-3 rounded-xl border border-slate-300 font-bold text-slate-700">
                Temizle
              </button>
              <button
                type="button"
                onClick={ara}
                className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700"
              >
                Ara
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
