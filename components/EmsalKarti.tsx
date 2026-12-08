import type { FiyatAnalizi } from "@/lib/fiyat";
import { sapmaSinifi, yuzdelikYorumu } from "@/lib/degerleme";
import BirimFiyatCubugu, { type CubukVerisi } from "@/components/BirimFiyatCubugu";

const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";
const yuzde = (s: number) => (s > 0 ? "+" : "") + s.toLocaleString("tr-TR") + "%";

const ROZET: Record<FiyatAnalizi["yontem"], string> = {
  mahalle: "bg-emerald-100 text-emerald-800",
  ilce: "bg-sky-100 text-sky-800",
  il: "bg-indigo-100 text-indigo-800",
  bolgesel: "bg-amber-100 text-amber-900",
  yok: "bg-slate-200 text-slate-700",
};

const NOT_RENGI = {
  mahalle: "bg-emerald-50 text-emerald-900 ring-emerald-200",
  ilce: "bg-sky-50 text-sky-900 ring-sky-200",
  il: "bg-indigo-50 text-indigo-900 ring-indigo-200",
} as const;

const ETIKET_RENGI = {
  yesil: "text-emerald-600",
  mavi: "text-blue-700",
  turuncu: "text-orange-600",
  kirmizi: "text-rose-600",
} as const;

function cubukVerisi(a: FiyatAnalizi): CubukVerisi | null {
  const d = a.degerleme;
  if (d) {
    return { min: d.min, ort: d.ortalama, max: d.max, ilan: a.ilanBirimFiyat, ton: d.ton, yorum: d.yorum, n: d.benzerler.length };
  }
  if (a.yontem === "bolgesel" && a.bant) {
    const merkez = a.medyanBirimFiyat ?? a.bant.merkez;
    const s = sapmaSinifi(((a.ilanBirimFiyat - merkez) / merkez) * 100);
    const konum = a.ilanBirimFiyat < a.bant.min ? "altında" : a.ilanBirimFiyat > a.bant.max ? "üzerinde" : "içinde";
    return {
      min: a.bant.min,
      ort: merkez,
      max: a.bant.max,
      ilan: a.ilanBirimFiyat,
      ton: s.ton,
      ortEtiket: "Bölgesel tahmin",
      ornek: a.bant.ornek,
      yorum: `İstenen m² fiyatı bölgesel tahmin bandının ${konum}. Bu bant satış emsali değildir${a.bant.ornek ? " (demo değeri)" : ""}.`,
    };
  }
  if (a.emsaller.length >= 2 && a.ortalamaBirimFiyat) {
    const b = a.emsaller.map((e) => e.birimFiyat);
    const ort = a.ortalamaBirimFiyat;
    const s = sapmaSinifi(((a.ilanBirimFiyat - ort) / ort) * 100);
    return {
      min: Math.min(...b),
      ort,
      max: Math.max(...b),
      ilan: a.ilanBirimFiyat,
      ton: s.ton,
      n: b.length,
      yorum: yuzdelikYorumu(b, a.ilanBirimFiyat, "bölgedeki test emsallerinin"),
    };
  }
  return null;
}

export default function EmsalKarti({ a }: { a: FiyatAnalizi }) {
  const d = a.degerleme;
  const cubuk = cubukVerisi(a);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">Bölge emsal değerlemesi</h2>
        <span className={"rounded-full px-3 py-1 text-[11px] font-semibold " + ROZET[a.yontem]}>
          Hesaplama yöntemi: {a.yontemEtiketi}
        </span>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">Güven: {a.guven}</span>
      </div>

      {a.yontem === "yok" ? (
        <p className="text-sm text-slate-500">
          Bu bölge, imar durumu ve nitelik için karşılaştırılabilir ilan ya da emsal verisi bulunamadı.
        </p>
      ) : (
        <>
          {d && (
            <p className={"mb-4 rounded-xl px-4 py-2.5 text-xs font-medium ring-1 ring-inset " + NOT_RENGI[d.kademe]}>
              {d.kademeNotu} ({d.benzerler.length} ilan, imar: {d.imarEtiketi}).
            </p>
          )}

          {d ? (
            <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <div className="text-[11px] text-slate-500">Temizlenmiş emsal sayısı</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{d.benzerler.length}</div>
                <div className="text-[11px] text-slate-400">{d.hamSayisi} ham · {d.elenen.length} elendi</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <div className="text-[11px] text-slate-500">Bölge ortalaması (m²)</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{tl(d.ortalama)}</div>
                <div className="text-[11px] text-slate-400">medyan {tl(d.medyan)}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <div className="text-[11px] text-slate-500">Tahmini gösterge değer</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{tl(d.gostergeDeger)}</div>
                <div className="text-[11px] text-slate-400">
                  İstenen fiyat farkı: {d.fark >= 0 ? "+" : "−"}{tl(Math.abs(d.fark))}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <div className="text-[11px] text-slate-500">Emsale göre sapma</div>
                <div className={"mt-1 text-lg font-bold " + ETIKET_RENGI[d.ton]}>{yuzde(d.sapmaYuzde)}</div>
                <div className={"text-[11px] font-semibold " + ETIKET_RENGI[d.ton]}>{d.sapmaEtiketi}</div>
              </div>
            </div>
          ) : (
            <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <div className="text-[11px] text-slate-500">Temizlenmiş emsal sayısı</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{a.emsalSayisi}</div>
                <div className="text-[11px] text-slate-400">{a.hamEmsalSayisi} ham · {a.elenenSayisi} elendi</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <div className="text-[11px] text-slate-500">Bölge medyan m² fiyatı</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{a.medyanBirimFiyat ? tl(a.medyanBirimFiyat) : "—"}</div>
                {a.yontem === "bolgesel" && <div className="text-[11px] text-amber-700">tahmin</div>}
              </div>
              {a.yontem === "bolgesel" && a.bant ? (
                <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-100">
                  <div className="text-[11px] text-amber-700">Tahmin bandı (TL/m²)</div>
                  <div className="mt-1 text-lg font-bold text-slate-900">
                    {a.bant.min.toLocaleString("tr-TR")} – {a.bant.max.toLocaleString("tr-TR")}
                  </div>
                  {a.bant.ornek && <div className="text-[11px] font-semibold text-amber-700">ÖRNEK DEĞER</div>}
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                  <div className="text-[11px] text-slate-500">Ortalama m²</div>
                  <div className="mt-1 text-lg font-bold text-slate-900">{a.ortalamaBirimFiyat ? tl(a.ortalamaBirimFiyat) : "—"}</div>
                </div>
              )}
              <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                <div className="text-[11px] text-slate-500">İlanın sapması</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{a.sapmaYuzde === null ? "—" : yuzde(a.sapmaYuzde)}</div>
                {!a.yeterliVeri && <div className="text-[11px] text-slate-400">güvenilir değil</div>}
              </div>
            </div>
          )}

          {a.uyarilar.length > 0 && (
            <ul className="mb-4 space-y-1">
              {a.uyarilar.map((u, k) => (
                <li key={k} className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">{u}</li>
              ))}
            </ul>
          )}

          {cubuk && (
            <div className="mb-5">
              <h3 className="mb-2 text-sm font-semibold text-slate-700">m² birim fiyat konumu</h3>
              <BirimFiyatCubugu v={cubuk} />
            </div>
          )}

          {d && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-400">
                    <th className="py-1 font-medium">{d.kademe === "mahalle" ? "Mahalle" : "İlçe · Mahalle"}</th>
                    <th className="font-medium">m²</th>
                    <th className="font-medium">İstenen fiyat</th>
                    <th className="font-medium">m² birim</th>
                  </tr>
                </thead>
                <tbody>
                  {d.benzerler.map((b) => (
                    <tr key={b.id} className="border-t border-slate-100">
                      <td className="py-1.5">{d.kademe === "mahalle" ? b.mahalle : `${b.ilce} · ${b.mahalle}`}</td>
                      <td>{b.m2.toLocaleString("tr-TR")}</td>
                      <td>{tl(b.fiyat)}</td>
                      <td className="font-semibold">{tl(b.birim)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!d && a.emsaller.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-400">
                    <th className="py-1 font-medium">Tarih</th><th className="font-medium">Mahalle</th><th className="font-medium">m²</th><th className="font-medium">Fiyat</th><th className="font-medium">m² birim</th>
                  </tr>
                </thead>
                <tbody>
                  {a.emsaller.map((e) => (
                    <tr key={e.id} className="border-t border-slate-100">
                      <td className="py-1.5">{e.tarih}</td><td>{e.mahalle}</td><td>{e.m2.toLocaleString("tr-TR")}</td><td>{tl(e.fiyat)}</td><td>{tl(e.birimFiyat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {d && d.elenen.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-slate-600">Aykırı değer olarak elenen ilanlar ({d.elenen.length})</summary>
              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                {d.elenen.map((e) => (
                  <li key={e.benzer.id} className="rounded-lg border border-slate-100 p-2">
                    {e.benzer.ilce} · {e.benzer.mahalle} · {e.benzer.m2.toLocaleString("tr-TR")} m² · {tl(e.benzer.fiyat)} ({tl(e.benzer.birim)}/m²). <b>{e.sebep}</b>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <p className="mt-4 text-xs leading-relaxed text-slate-400">
        {d
          ? "Karşılaştırma, platformdaki benzer ilanların istenen fiyatlarına dayanır; gerçekleşmiş satış fiyatı değildir. Yatırım veya hukuki tavsiye değildir."
          : "Emsal verileri şu an test amaçlı örnek veridir. Yatırım veya hukuki tavsiye değildir."}
      </p>
    </div>
  );
}
