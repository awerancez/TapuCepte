"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ParselHarita from "@/components/ParselHarita";
import { norm } from "@/lib/metin";
import { idariListe, parselGetir } from "@/lib/tkgmIstemci";
import FotoSecici, { FotoDurumu } from "@/components/FotoSecici";
import FormatliSayiInput from "@/components/FormatliSayiInput";
import { rawYap } from "@/lib/sayi";
import EkAlanlar from "@/components/EkAlanlar";
import { Ek, BOS_EK, ekGovde, ekOku } from "@/lib/ek";

type Oge = { id: string; text: string };
type Ozellik = { alan: number | null; nitelik: string | null; mevkii: string | null; pafta: string | null };
type Dogrulama = { geometry: unknown; ozellikler: Ozellik };
type Hata = { mesaj: string; oneriler: string[] };

const NITELIKLER = ["Arsa", "Tarla", "Bahçe", "Zeytinlik", "Bağ", "Diğer"];
const IMARLAR = [
  "Konut imarlı",
  "Ticari imarlı",
  "Sanayi imarlı",
  "Karma imarlı",
  "İmarsız (tarım arazisi)",
  "Bilinmiyor",
];

const girdi =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500";
const etiket = "block text-xs font-bold text-slate-600 mb-1";

async function getListe(url: string): Promise<Oge[]> {
  const p = new URL(url, "http://x").searchParams;
  return idariListe(p.get("tip") as "il" | "ilce" | "mahalle", p.get("id") ?? undefined);
}

export default function YeniIlanModal() {
  const router = useRouter();
  const [acik, setAcik] = useState(false);

  const [iller, setIller] = useState<Oge[]>([]);
  const [ilceler, setIlceler] = useState<Oge[]>([]);
  const [mahalleler, setMahalleler] = useState<Oge[]>([]);
  const [ilId, setIlId] = useState("");
  const [ilceId, setIlceId] = useState("");
  const [mahalleId, setMahalleId] = useState("");
  const [mahAra, setMahAra] = useState("");

  const [ada, setAda] = useState("");
  const [parsel, setParsel] = useState("");
  const [m2, setM2] = useState("");
  const [fiyat, setFiyat] = useState("");
  const [nitelik, setNitelik] = useState("Arsa");
  const [imar, setImar] = useState(IMARLAR[0]);
  const [fotolar, setFotolar] = useState<FotoDurumu>({ dosyalar: [], urller: [] });
  const [sahip, setSahip] = useState("");
  const [telefon, setTelefon] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [sifre, setSifre] = useState("");
  const [ek, setEk] = useState<Ek>(BOS_EK);

  const [dogrulama, setDogrulama] = useState<Dogrulama | null>(null);
  const [dogrulamasiz, setDogrulamasiz] = useState(false);
  const [hata, setHata] = useState<Hata | null>(null);
  const [yuk, setYuk] = useState<"" | "liste" | "dogrula" | "kaydet">("");

  const ad = (liste: Oge[], id: string) => liste.find((o) => o.id === id)?.text ?? "";
  const adaOk = /^\d+$/.test(ada.trim());
  const parselOk = /^\d+$/.test(parsel.trim());

  async function ac() {
    setAcik(true);
    if (iller.length) return;
    setYuk("liste");
    try {
      setIller(await getListe("/api/idari?tip=il"));
    } catch (e) {
      setHata({ mesaj: e instanceof Error ? e.message : "İl listesi alınamadı", oneriler: [] });
    } finally {
      setYuk("");
    }
  }

  function sifirlaDogrulama() {
    setDogrulama(null);
    setHata(null);
  }

  async function ilSec(id: string) {
    setIlId(id);
    setIlceId("");
    setMahalleId("");
    setIlceler([]);
    setMahalleler([]);
    setMahAra("");
    sifirlaDogrulama();
    if (!id) return;
    try {
      setIlceler(await getListe("/api/idari?tip=ilce&id=" + id));
    } catch (e) {
      setHata({ mesaj: e instanceof Error ? e.message : "İlçe listesi alınamadı", oneriler: [] });
    }
  }

  async function ilceSec(id: string) {
    setIlceId(id);
    setMahalleId("");
    setMahalleler([]);
    setMahAra("");
    sifirlaDogrulama();
    if (!id) return;
    try {
      setMahalleler(await getListe("/api/idari?tip=mahalle&id=" + id));
    } catch (e) {
      setHata({ mesaj: e instanceof Error ? e.message : "Mahalle listesi alınamadı", oneriler: [] });
    }
  }

  async function dogrula() {
    setHata(null);
    setDogrulama(null);
    if (!mahalleId) return setHata({ mesaj: "Önce il, ilçe ve mahalle seçin.", oneriler: [] });
    if (!adaOk) return setHata({ mesaj: "Ada numarası sadece rakam olmalı (ör. 1253).", oneriler: [] });
    if (!parselOk) return setHata({ mesaj: "Parsel numarası sadece rakam olmalı (ör. 1).", oneriler: [] });

    setYuk("dogrula");
    try {
      const q = new URLSearchParams({
        mahalleId,
        ada: ada.trim(),
        parsel: parsel.trim(),
        il: ad(iller, ilId),
        ilce: ad(ilceler, ilceId),
        mahalle: ad(mahalleler, mahalleId),
      });
      const { ok, d } = await parselGetir({
        mahalleId,
        il: ad(iller, ilId),
        ilce: ad(ilceler, ilceId),
        mahalle: ad(mahalleler, mahalleId),
        ada: ada.trim(),
        parsel: parsel.trim(),
      });
      if (!ok) {
        setHata({ mesaj: d.hata || "Parsel sorgulanamadı", oneriler: d.oneriler ?? [] });
        return;
      }
      setDogrulama(d as Dogrulama);
      const o = (d as Dogrulama).ozellikler;
      if (o.alan) setM2(rawYap(o.alan));
      const eslesen = NITELIKLER.find((n) => o.nitelik && norm(o.nitelik).includes(norm(n)));
      if (eslesen) setNitelik(eslesen);
    } catch {
      setHata({ mesaj: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.", oneriler: [] });
    } finally {
      setYuk("");
    }
  }

  const m2Sayi = Number(m2.replace(",", "."));
  const fiyatSayi = Number(fiyat.replace(/[^\d]/g, ""));
  const tkgmAlan = dogrulama?.ozellikler.alan ?? null;
  const alanFarki = tkgmAlan && m2Sayi ? Math.abs(m2Sayi - tkgmAlan) / tkgmAlan : 0;

  async function kaydet() {
    setHata(null);
    if (!dogrulama && !dogrulamasiz) {
      return setHata({
        mesaj: "Önce \"Parseli Doğrula\" butonuna basın ya da \"Doğrulamadan kaydet\" kutusunu işaretleyin.",
        oneriler: [],
      });
    }
    if (!(m2Sayi > 0)) return setHata({ mesaj: "Geçerli bir m² girin.", oneriler: [] });
    if (!(fiyatSayi > 0)) return setHata({ mesaj: "Geçerli bir fiyat girin (ör. 1850000).", oneriler: [] });
    if (sifre.length < 4) return setHata({ mesaj: "Yönetim şifresi en az 4 karakter olmalı.", oneriler: [] });

    setYuk("kaydet");
    try {
      let yuklenen: string[] = [];
      if (fotolar.dosyalar.length) {
        const fd = new FormData();
        fotolar.dosyalar.forEach((f) => fd.append("dosyalar", f));
        const fr = await fetch("/api/foto", { method: "POST", body: fd });
        const fdata = await fr.json().catch(() => ({}));
        if (!fr.ok) return setHata({ mesaj: fdata.hata || "Fotoğraflar yüklenemedi.", oneriler: [] });
        yuklenen = fdata.urller ?? [];
      }
      const r = await fetch("/api/ilan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          il: ad(iller, ilId),
          ilce: ad(ilceler, ilceId),
          mahalle: ad(mahalleler, mahalleId),
          mahalleId,
          ada: ada.trim(),
          parsel: parsel.trim(),
          m2: m2Sayi,
          fiyat: fiyatSayi,
          nitelik,
          imar,
          dogrulamasiz: !dogrulama,
          tarayiciDogrulama: dogrulama
            ? {
                alan: dogrulama.ozellikler.alan ?? null,
                nitelik: dogrulama.ozellikler.nitelik ?? null,
                merkez: (dogrulama as unknown as { merkez?: { lat: number; lon: number } | null }).merkez ?? null,
              }
            : undefined,
          fotograflar: [...yuklenen, ...fotolar.urller],
          sahipAdi: sahip.trim(),
          telefon: telefon.trim(),
          aciklama: aciklama.trim(),
          yonetimSifresi: sifre,
          ...ekGovde(ek),
        }),
      });
      const d = await r.json();
      if (!r.ok) return setHata({ mesaj: d.hata || "Kaydedilemedi", oneriler: [] });
      setAcik(false);
      router.push("/ilan/" + d.id);
      router.refresh();
    } catch {
      setHata({ mesaj: "Sunucuya ulaşılamadı.", oneriler: [] });
    } finally {
      setYuk("");
    }
  }

  const gorunenMahalleler = mahAra.trim()
    ? mahalleler.filter((m) => norm(m.text).includes(norm(mahAra)))
    : mahalleler;

  return (
    <>
      <button
        onClick={ac}
        className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-2.5 rounded-lg shadow whitespace-nowrap"
      >
        + Ücretsiz İlan Ver
      </button>

      {acik && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setAcik(false)}>
          <div
            className="bg-white text-slate-900 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-extrabold">Yeni İlan Ekle</h2>
                <p className="text-xs text-slate-500">Konumu seçin, parseli doğrulayın, bilgileri kontrol edip kaydedin.</p>
              </div>
              <button onClick={() => setAcik(false)} className="w-9 h-9 rounded-full bg-slate-100 font-bold" aria-label="Kapat">✕</button>
            </div>

            {/* Konum */}
            <div className="bg-slate-50 rounded-2xl p-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className={etiket}>1. İL</label>
                <select className={girdi} value={ilId} onChange={(e) => ilSec(e.target.value)}>
                  <option value="">{yuk === "liste" ? "Yükleniyor..." : "Seçin"}</option>
                  {iller.map((o) => <option key={o.id} value={o.id}>{o.text}</option>)}
                </select>
              </div>
              <div>
                <label className={etiket}>2. İLÇE</label>
                <select className={girdi} value={ilceId} disabled={!ilceler.length} onChange={(e) => ilceSec(e.target.value)}>
                  <option value="">Seçin</option>
                  {ilceler.map((o) => <option key={o.id} value={o.id}>{o.text}</option>)}
                </select>
              </div>
              <div>
                <label className={etiket}>3. MAHALLE / KÖY ({mahalleler.length})</label>
                <select
                  className={girdi}
                  value={mahalleId}
                  disabled={!mahalleler.length}
                  onChange={(e) => { setMahalleId(e.target.value); sifirlaDogrulama(); }}
                >
                  <option value="">Seçin</option>
                  {gorunenMahalleler.map((o) => <option key={o.id} value={o.id}>{o.text}</option>)}
                </select>
              </div>
              {mahalleler.length > 12 && (
                <div className="sm:col-span-3">
                  <input
                    className={girdi}
                    placeholder="Mahalle ara (Türkçe karakter fark etmez, ör. hatip)"
                    value={mahAra}
                    onChange={(e) => setMahAra(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Ada / parsel */}
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] mt-4 items-end">
              <div>
                <label className={etiket}>ADA</label>
                <input
                  className={girdi + (ada && !adaOk ? " border-red-400" : "")}
                  inputMode="numeric"
                  placeholder="ör. 1253"
                  value={ada}
                  onChange={(e) => { setAda(e.target.value); sifirlaDogrulama(); }}
                />
              </div>
              <div>
                <label className={etiket}>PARSEL</label>
                <input
                  className={girdi + (parsel && !parselOk ? " border-red-400" : "")}
                  inputMode="numeric"
                  placeholder="ör. 1"
                  value={parsel}
                  onChange={(e) => { setParsel(e.target.value); sifirlaDogrulama(); }}
                  onKeyDown={(e) => e.key === "Enter" && dogrula()}
                />
              </div>
              <button
                type="button"
                onClick={dogrula}
                disabled={yuk === "dogrula"}
                className="bg-slate-900 text-white font-bold px-4 py-2 rounded-xl text-sm disabled:opacity-50"
              >
                {yuk === "dogrula" ? "Sorgulanıyor..." : "Parseli Doğrula"}
              </button>
            </div>

            {/* Hata */}
            {hata && (
              <div className="mt-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm p-3">
                <p>{hata.mesaj}</p>
                {hata.oneriler.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {hata.oneriler.map((o) => (
                      <span key={o} className="bg-white border border-red-200 rounded-lg px-2 py-1 text-xs">{o}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Harita önizleme */}
            <div className="mt-4">
              {dogrulama ? (
                <>
                  <ParselHarita geometry={dogrulama.geometry} yukseklik="h-60" />
                  <div className="mt-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm p-3">
                    <b>TKGM kaydı bulundu.</b>{" "}
                    {dogrulama.ozellikler.alan ? `Resmi alan: ${dogrulama.ozellikler.alan.toLocaleString("tr-TR")} m²` : "Alan bilgisi yok"}
                    {dogrulama.ozellikler.nitelik ? ` · Nitelik: ${dogrulama.ozellikler.nitelik}` : ""}
                    {dogrulama.ozellikler.mevkii ? ` · Mevkii: ${dogrulama.ozellikler.mevkii}` : ""}
                  </div>
                </>
              ) : (
                <div className="h-28 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-sm text-slate-500 text-center px-4">
                  Parsel doğrulanınca harita önizlemesi burada görünecek.
                </div>
              )}
            </div>

            {/* İlan bilgileri */}
            <div className="grid gap-3 sm:grid-cols-2 mt-4">
              <div>
                <label className={etiket}>m² (ALAN)</label>
                <FormatliSayiInput className={girdi} ondalik={2} value={m2} onChange={setM2} placeholder="ör. 1.250,50" />
              </div>
              <div>
                <label className={etiket}>FİYAT (TL)</label>
                <FormatliSayiInput className={girdi} value={fiyat} onChange={setFiyat} placeholder="ör. 1.850.000" />
              </div>
              <div>
                <label className={etiket}>NİTELİK</label>
                <select className={girdi} value={nitelik} onChange={(e) => setNitelik(e.target.value)}>
                  {NITELIKLER.map((n) => <option key={n}>{n}</option>)}
                </select>
              </div>
              <div>
                <label className={etiket}>İMAR DURUMU (beyan)</label>
                <select className={girdi} value={imar} onChange={(e) => setImar(e.target.value)}>
                  {IMARLAR.map((n) => <option key={n}>{n}</option>)}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 mt-4">
              <div>
                <label className={etiket}>İLAN SAHİBİ ADI SOYADI</label>
                <input className={girdi} maxLength={80} value={sahip} onChange={(e) => setSahip(e.target.value)} placeholder="ör. Ahmet Yılmaz" />
              </div>
              <div>
                <label className={etiket}>CEP TELEFONU</label>
                <input className={girdi} inputMode="tel" maxLength={30} value={telefon} onChange={(e) => setTelefon(e.target.value)} placeholder="ör. 0555 123 45 67" />
                <p className="text-[11px] text-slate-500 mt-1">Telefon ilan sayfasında herkese açık görünür.</p>
              </div>
              <div className="sm:col-span-2">
                <label className={etiket}>AÇIKLAMA (isteğe bağlı)</label>
                <textarea className={girdi} rows={3} maxLength={2000} value={aciklama} onChange={(e) => setAciklama(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className={etiket}>YÖNETİM ŞİFRESİ (en az 4 karakter)</label>
                <input type="password" className={girdi} maxLength={64} value={sifre} onChange={(e) => setSifre(e.target.value)} />
                <p className="text-[11px] text-slate-500 mt-1">İlanı düzenlemek veya kaldırmak için gerekir. Not alın.</p>
              </div>
            </div>

            <div className="mt-4">
              <EkAlanlar ek={ek} onChange={setEk} />
            </div>

            <div className="mt-4">
              <FotoSecici durum={fotolar} onChange={setFotolar} />
            </div>

            {alanFarki > 0.05 && tkgmAlan && (
              <p className="mt-3 text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3">
                Girdiğiniz alan ({m2Sayi.toLocaleString("tr-TR")} m²) TKGM kaydından ({tkgmAlan.toLocaleString("tr-TR")} m²) %{Math.round(alanFarki * 100)} farklı. Lütfen kontrol edin.
              </p>
            )}

            {!dogrulama && (
              <label className="flex items-center gap-2 mt-4 text-sm text-slate-600">
                <input type="checkbox" checked={dogrulamasiz} onChange={(e) => setDogrulamasiz(e.target.checked)} />
                Doğrulamadan kaydet (ilanda &quot;Doğrulanmadı&quot; rozeti görünür)
              </label>
            )}

            <button
              type="button"
              onClick={kaydet}
              disabled={yuk === "kaydet"}
              className="mt-5 w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 disabled:opacity-50"
            >
              {yuk === "kaydet" ? "Kaydediliyor..." : "İlanı Kaydet"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
