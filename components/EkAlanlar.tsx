"use client";
import { Ek, OZELLIK_GRUPLARI } from "@/lib/ek";

const girdi =
  "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500";
const etiket = "block text-xs font-bold text-slate-600 mb-1";

type MetinAlani = Exclude<keyof Ek, "ozellikler">;

function Secim({ ad, deger, secenekler, onChange }: { ad: string; deger: string; secenekler: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label className={etiket}>{ad}</label>
      <select className={girdi} value={deger} onChange={(e) => onChange(e.target.value)}>
        <option value="">Belirtilmedi</option>
        {secenekler.map((s) => <option key={s}>{s}</option>)}
      </select>
    </div>
  );
}

export default function EkAlanlar({ ek, onChange, acik = false }: { ek: Ek; onChange: (e: Ek) => void; acik?: boolean }) {
  const g = (k: MetinAlani, v: string) => onChange({ ...ek, [k]: v });
  const ozTog = (o: string) =>
    onChange({
      ...ek,
      ozellikler: ek.ozellikler.includes(o) ? ek.ozellikler.filter((x) => x !== o) : [...ek.ozellikler, o],
    });

  return (
    <details open={acik} className="rounded-2xl border border-slate-200 p-4">
      <summary className="cursor-pointer text-xs font-bold text-slate-600">
        İLAN DETAYLARI VE DANIŞMAN BİLGİSİ (isteğe bağlı)
      </summary>

      <div className="grid gap-3 sm:grid-cols-2 mt-4">
        <Secim ad="KİMDEN" deger={ek.kimden} secenekler={["Sahibinden", "Emlak Ofisinden"]} onChange={(v) => g("kimden", v)} />
        <Secim ad="TAKAS" deger={ek.takas} secenekler={["Evet", "Hayır"]} onChange={(v) => g("takas", v)} />
        <Secim ad="KREDİYE UYGUNLUK" deger={ek.krediUygun} secenekler={["Uygun", "Uygun Değil"]} onChange={(v) => g("krediUygun", v)} />
        <Secim ad="TAPU DURUMU" deger={ek.tapuDurumu} secenekler={["Müstakil Tapulu", "Hisseli Tapulu", "Diğer"]} onChange={(v) => g("tapuDurumu", v)} />
        <div>
          <label className={etiket}>KAKS (EMSAL)</label>
          <input className={girdi} maxLength={12} value={ek.kaks} onChange={(e) => g("kaks", e.target.value)} placeholder="ör. 0.40" />
        </div>
        <div>
          <label className={etiket}>GABARİ</label>
          <input className={girdi} maxLength={24} value={ek.gabari} onChange={(e) => g("gabari", e.target.value)} placeholder="ör. 6.50 m" />
        </div>
        <div>
          <label className={etiket}>EMLAK FİRMASI ADI</label>
          <input className={girdi} maxLength={80} value={ek.firmaAdi} onChange={(e) => g("firmaAdi", e.target.value)} placeholder="Bireysel satıcıysa boş bırakın" />
        </div>
        <div>
          <label className={etiket}>YETKİ BELGE NO</label>
          <input className={girdi} maxLength={30} value={ek.yetkiBelgeNo} onChange={(e) => g("yetkiBelgeNo", e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label className={etiket}>İŞ TELEFONU (sabit)</label>
          <input className={girdi} inputMode="tel" maxLength={30} value={ek.isTel} onChange={(e) => g("isTel", e.target.value)} placeholder="ör. 0282 123 45 67" />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {OZELLIK_GRUPLARI.map((grup) => (
          <div key={grup.ad}>
            <div className={etiket}>{grup.ad.toLocaleUpperCase("tr")}</div>
            <div className="flex flex-wrap gap-2">
              {grup.ogeler.map((o) => {
                const secili = ek.ozellikler.includes(o);
                return (
                  <button
                    key={o}
                    type="button"
                    onClick={() => ozTog(o)}
                    aria-pressed={secili}
                    className={
                      "px-3 py-1.5 rounded-lg text-xs font-semibold border " +
                      (secili ? "bg-yellow-200 border-yellow-400 text-slate-900" : "bg-white border-slate-300 text-slate-600")
                    }
                  >
                    {secili ? "✓ " : ""}{o}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-500 mt-3">Bu bilgiler ilan sahibinin beyanıdır, ilan sayfasında bu şekilde gösterilir.</p>
    </details>
  );
}
