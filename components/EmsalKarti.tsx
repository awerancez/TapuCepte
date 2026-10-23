import type { FiyatAnalizi } from "@/lib/fiyat";

const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";

const ROZET: Record<FiyatAnalizi["yontem"], string> = {
  mahalle: "bg-emerald-100 text-emerald-800",
  ilce: "bg-sky-100 text-sky-800",
  bolgesel: "bg-amber-100 text-amber-900",
  yok: "bg-slate-200 text-slate-700",
};

export default function EmsalKarti({ a }: { a: FiyatAnalizi }) {
  const sapmaRenk = !a.yeterliVeri
    ? "text-slate-500"
    : (a.sapmaYuzde ?? 0) > 0
      ? "text-red-600"
      : "text-emerald-600";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <h2 className="font-extrabold">Bölge Emsal Değerlemesi</h2>
        <span className={"px-2 py-1 rounded text-[11px] font-bold " + ROZET[a.yontem]}>
          Hesaplama Yöntemi: {a.yontemEtiketi}
        </span>
        <span className="px-2 py-1 rounded bg-slate-100 text-slate-600 text-[11px] font-bold">Güven: {a.guven}</span>
      </div>

      {a.yontem === "yok" ? (
        <p className="text-slate-500 text-sm">Bu bölge ve nitelik için emsal ya da bölgesel bant verisi yok.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] font-bold text-slate-400">TEMİZLENMİŞ EMSAL SAYISI</div>
              <div className="font-extrabold">{a.emsalSayisi}</div>
              <div className="text-[11px] text-slate-500">{a.hamEmsalSayisi} ham · {a.elenenSayisi} elendi</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] font-bold text-slate-400">BÖLGE MEDYAN M² FİYATI</div>
              <div className="font-extrabold">{a.medyanBirimFiyat ? tl(a.medyanBirimFiyat) : "—"}</div>
              {a.yontem === "bolgesel" && <div className="text-[11px] text-amber-700">tahmin</div>}
            </div>
            {a.yontem === "bolgesel" && a.bant ? (
              <div className="rounded-lg bg-amber-50 p-3">
                <div className="text-[10px] font-bold text-amber-700">TAHMİN BANDI (TL/m²)</div>
                <div className="font-extrabold">{a.bant.min.toLocaleString("tr-TR")} – {a.bant.max.toLocaleString("tr-TR")}</div>
                {a.bant.ornek && <div className="text-[11px] font-bold text-amber-700">ÖRNEK DEĞER</div>}
              </div>
            ) : (
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-[10px] font-bold text-slate-400">ORTALAMA M²</div>
                <div className="font-extrabold">{a.ortalamaBirimFiyat ? tl(a.ortalamaBirimFiyat) : "—"}</div>
              </div>
            )}
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="text-[10px] font-bold text-slate-400">İLANIN SAPMASI</div>
              <div className={"font-extrabold " + sapmaRenk}>
                {a.sapmaYuzde === null ? "—" : (a.sapmaYuzde > 0 ? "+" : "") + a.sapmaYuzde + "%"}
              </div>
              {!a.yeterliVeri && <div className="text-[11px] text-slate-500">güvenilir değil</div>}
            </div>
          </div>

          {a.uyarilar.length > 0 && (
            <ul className="mb-3 space-y-1">
              {a.uyarilar.map((u, k) => (
                <li key={k} className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-2">{u}</li>
              ))}
            </ul>
          )}

          {a.emsaller.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-400 text-xs">
                    <th className="py-1">Tarih</th><th>Mahalle</th><th>m²</th><th>Fiyat</th><th>m² birim</th>
                  </tr>
                </thead>
                <tbody>
                  {a.emsaller.map((e) => (
                    <tr key={e.id} className="border-t">
                      <td className="py-1">{e.tarih}</td>
                      <td>{e.mahalle}</td>
                      <td>{e.m2}</td>
                      <td>{tl(e.fiyat)}</td>
                      <td>{tl(e.birimFiyat)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {a.elenenler.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-bold text-slate-600">
                Aykırı değer olarak elenen emsaller ({a.elenenler.length})
              </summary>
              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                {a.elenenler.map((e) => (
                  <li key={e.id} className="border rounded-lg p-2">
                    {e.tarih} · {e.m2} m² · {tl(e.fiyat)} ({tl(e.birimFiyat)}/m²). <b>{e.sebep}</b>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <p className="text-xs text-slate-400 mt-3">
        Emsal verileri şu an test amaçlı örnek veridir. Yatırım veya hukuki tavsiye değildir.
      </p>
    </div>
  );
}
