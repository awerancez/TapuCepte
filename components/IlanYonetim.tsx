"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import FotoSecici, { FotoDurumu } from "@/components/FotoSecici";
import FormatliSayiInput from "@/components/FormatliSayiInput";
import { rawYap } from "@/lib/sayi";
import { sayiCevir } from "@/lib/filtre";
import { telefonGoster } from "@/lib/telefon";
import EkAlanlar from "@/components/EkAlanlar";
import { Ek, BOS_EK, ekGovde, ekOku } from "@/lib/ek";
import type { AcikIlan } from "@/lib/tipler";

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

type Props = {
  ilan: AcikIlan;
  boyut?: "kart" | "detay";
  sonra?: "yenile" | "ana"; // silince nereye gidilsin
};

export default function IlanYonetim({ ilan, boyut = "kart", sonra = "yenile" }: Props) {
  const router = useRouter();
  const [mod, setMod] = useState<null | "duzenle" | "sil">(null);
  const [yuk, setYuk] = useState(false);
  const [hata, setHata] = useState("");
  const [sifre, setSifre] = useState("");

  const [fiyat, setFiyat] = useState("");
  const [m2, setM2] = useState("");
  const [nitelik, setNitelik] = useState("");
  const [imar, setImar] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [sahip, setSahip] = useState("");
  const [telefon, setTelefon] = useState("");
  const [foto, setFoto] = useState<FotoDurumu>({ dosyalar: [], urller: [] });
  const [ek, setEk] = useState<Ek>(BOS_EK);

  function ac(m: "duzenle" | "sil") {
    setFiyat(rawYap(ilan.fiyat, 0));
    setM2(rawYap(ilan.m2));
    setNitelik(ilan.nitelik);
    setImar(ilan.imar);
    setAciklama(ilan.aciklama ?? "");
    setSahip(ilan.sahipAdi ?? "");
    setTelefon(ilan.telefon ? telefonGoster(ilan.telefon) : "");
    setFoto({ dosyalar: [], urller: ilan.fotograflar ?? [] });
    setEk(ekOku(ilan));
    setSifre("");
    setHata("");
    setMod(m);
  }

  async function kaydet() {
    setHata("");
    const f = sayiCevir(fiyat);
    const a = sayiCevir(m2);
    if (!f || f <= 0) return setHata("Geçerli bir fiyat girin.");
    if (!a || a <= 0) return setHata("Geçerli bir m² girin.");
    if (!sifre) return setHata("Yönetim şifresini girin.");

    setYuk(true);
    try {
      let yuklenen: string[] = [];
      if (foto.dosyalar.length) {
        const fd = new FormData();
        foto.dosyalar.forEach((x) => fd.append("dosyalar", x));
        const fr = await fetch("/api/foto", { method: "POST", body: fd });
        const fdata = await fr.json().catch(() => ({}));
        if (!fr.ok) return setHata(fdata.hata || "Fotoğraflar yüklenemedi.");
        yuklenen = fdata.urller ?? [];
      }
      const r = await fetch(`/api/ilan/${ilan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sifre,
          m2: a,
          fiyat: f,
          nitelik,
          imar,
          aciklama,
          sahipAdi: sahip,
          telefon,
          fotograflar: [...foto.urller, ...yuklenen],
          ...ekGovde(ek),
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setHata(d.hata || "Güncellenemedi.");
      setMod(null);
      router.refresh();
    } catch {
      setHata("Sunucuya ulaşılamadı.");
    } finally {
      setYuk(false);
    }
  }

  async function sil() {
    setHata("");
    if (!sifre) return setHata("Yönetim şifresini girin.");
    setYuk(true);
    try {
      const r = await fetch(`/api/ilan/${ilan.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sifre }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return setHata(d.hata || "İlan kaldırılamadı.");
      setMod(null);
      if (sonra === "ana") router.push("/");
      router.refresh();
    } catch {
      setHata("Sunucuya ulaşılamadı.");
    } finally {
      setYuk(false);
    }
  }

  const nitelikSecenek = NITELIKLER.includes(nitelik) || !nitelik ? NITELIKLER : [nitelik, ...NITELIKLER];
  const imarSecenek = IMARLAR.includes(imar) || !imar ? IMARLAR : [imar, ...IMARLAR];

  const butonBoy = boyut === "detay" ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs";

  const modal =
    mod &&
    createPortal(
      <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" onClick={() => !yuk && setMod(null)}>
        <div
          className="bg-white text-slate-900 rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {mod === "sil" ? (
            <>
              <h2 className="text-xl font-extrabold">İlanı kaldır</h2>
              <p className="text-sm text-slate-600 mt-2">
                <b>{ilan.mahalle} Mahallesi, {ilan.m2.toLocaleString("tr-TR")} m² {ilan.nitelik}</b> ilanı kalıcı olarak silinecek. Bu işlem geri alınamaz.
              </p>
              <label className={etiket + " mt-4"}>YÖNETİM ŞİFRESİ</label>
              <input
                type="password"
                className={girdi}
                value={sifre}
                onChange={(e) => setSifre(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sil()}
                autoFocus
              />
              {hata && <p className="mt-3 text-sm bg-red-50 border border-red-200 text-red-800 rounded-xl p-3">{hata}</p>}
              <div className="flex gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => setMod(null)}
                  disabled={yuk}
                  className="px-4 py-3 rounded-xl border border-slate-300 font-bold text-slate-700"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={sil}
                  disabled={yuk}
                  className="flex-1 bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 disabled:opacity-50"
                >
                  {yuk ? "Kaldırılıyor..." : "Evet, ilanı kaldır"}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-xl font-extrabold">İlanı düzenle</h2>
                  <p className="text-xs text-slate-500">
                    {ilan.il} / {ilan.ilce} / {ilan.mahalle} · Ada {ilan.ada} Parsel {ilan.parsel}. Konum değiştirilemez; yanlışsa ilanı kaldırıp yeniden verin.
                  </p>
                </div>
                <button onClick={() => setMod(null)} className="w-9 h-9 rounded-full bg-slate-100 font-bold" aria-label="Kapat">✕</button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={etiket}>FİYAT (TL)</label>
                  <FormatliSayiInput className={girdi} value={fiyat} onChange={setFiyat} />
                </div>
                <div>
                  <label className={etiket}>m² (ALAN)</label>
                  <FormatliSayiInput className={girdi} ondalik={2} value={m2} onChange={setM2} />
                </div>
                <div>
                  <label className={etiket}>NİTELİK</label>
                  <select className={girdi} value={nitelik} onChange={(e) => setNitelik(e.target.value)}>
                    {nitelikSecenek.map((n) => <option key={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className={etiket}>İMAR DURUMU (beyan)</label>
                  <select className={girdi} value={imar} onChange={(e) => setImar(e.target.value)}>
                    {imarSecenek.map((n) => <option key={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className={etiket}>İLAN SAHİBİ ADI SOYADI</label>
                  <input className={girdi} maxLength={80} value={sahip} onChange={(e) => setSahip(e.target.value)} />
                </div>
                <div>
                  <label className={etiket}>CEP TELEFONU</label>
                  <input className={girdi} inputMode="tel" maxLength={30} value={telefon} onChange={(e) => setTelefon(e.target.value)} placeholder="0555 123 45 67" />
                </div>
                <div className="sm:col-span-2">
                  <label className={etiket}>AÇIKLAMA</label>
                  <textarea className={girdi} rows={4} maxLength={2000} value={aciklama} onChange={(e) => setAciklama(e.target.value)} />
                </div>
              </div>

              <div className="mt-4">
                <EkAlanlar ek={ek} onChange={setEk} acik />
              </div>

              <div className="mt-4">
                <FotoSecici durum={foto} onChange={setFoto} />
              </div>

              <label className={etiket + " mt-4"}>YÖNETİM ŞİFRESİ</label>
              <input type="password" className={girdi} value={sifre} onChange={(e) => setSifre(e.target.value)} />

              {hata && <p className="mt-3 text-sm bg-red-50 border border-red-200 text-red-800 rounded-xl p-3">{hata}</p>}

              <button
                type="button"
                onClick={kaydet}
                disabled={yuk}
                className="mt-5 w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 disabled:opacity-50"
              >
                {yuk ? "Kaydediliyor..." : "Değişiklikleri kaydet"}
              </button>
            </>
          )}
        </div>
      </div>,
      document.body
    );

  return (
    <>
      <button
        type="button"
        onClick={() => ac("duzenle")}
        className={`${butonBoy} font-bold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`}
      >
        ✎ İlanı Düzenle
      </button>
      <button
        type="button"
        onClick={() => ac("sil")}
        className={`${butonBoy} font-bold rounded-lg border border-red-200 bg-white text-red-700 hover:bg-red-50`}
      >
        🗑 İlandan Kaldır
      </button>
      {modal}
    </>
  );
}
