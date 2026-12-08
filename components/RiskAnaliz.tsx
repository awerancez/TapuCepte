"use client";
import { useState } from "react";
import type { RiskSonucu, Bulgu, Adim } from "@/lib/analiz";

type Ton = { bar: string; kapsul: string; nokta: string; yuzey: string };

const TON: Record<string, Ton> = {
  düşük: { bar: "bg-emerald-500", kapsul: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", nokta: "bg-emerald-500", yuzey: "from-emerald-50" },
  orta: { bar: "bg-amber-400", kapsul: "bg-amber-50 text-amber-800 ring-amber-600/20", nokta: "bg-amber-500", yuzey: "from-amber-50" },
  yüksek: { bar: "bg-rose-500", kapsul: "bg-rose-50 text-rose-700 ring-rose-600/20", nokta: "bg-rose-500", yuzey: "from-rose-50" },
  belirsiz: { bar: "bg-slate-300", kapsul: "bg-slate-100 text-slate-600 ring-slate-500/20", nokta: "bg-slate-400", yuzey: "from-slate-100" },
};

const ton = (s: string): Ton => TON[s] ?? TON.belirsiz;
const bas = (s: string) => s.charAt(0).toLocaleUpperCase("tr") + s.slice(1);
const tl = (n: number) => Math.round(n).toLocaleString("tr-TR") + " TL";

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

function Kapsul({ seviye }: { seviye: string }) {
  const t = ton(seviye);
  return (
    <span className={"inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset " + t.kapsul}>
      <span className={"h-1.5 w-1.5 rounded-full " + t.nokta} aria-hidden="true" />
      {bas(seviye)}
    </span>
  );
}

function BulguKarti({ b }: { b: Bulgu }) {
  const t = ton(b.seviye);
  return (
    <article className="relative overflow-hidden rounded-2xl bg-white p-5 pl-6 shadow-sm ring-1 ring-slate-100 transition hover:shadow-md">
      <span className={"absolute inset-y-0 left-0 w-1.5 " + t.bar} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-500">{b.kategori}</div>
          <h4 className="mt-0.5 text-sm font-semibold leading-snug tracking-tight text-slate-900">{b.baslik}</h4>
        </div>
        <Kapsul seviye={b.seviye} />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{b.aciklama}</p>
      {b.metrikler.length > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {b.metrikler.map((m) => (
            <div key={m.ad} className="rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-100">
              <dt className="text-[11px] text-slate-500">{m.ad}</dt>
              <dd className="mt-0.5 break-words text-sm font-semibold text-slate-900">{m.deger}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-3 text-xs text-slate-400">
        <span className="font-medium text-slate-500">Kaynak:</span> {b.kaynak}
      </p>
    </article>
  );
}

export default function RiskAnaliz({ ilanId }: { ilanId: string }) {
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sonuc, setSonuc] = useState<RiskSonucu | null>(null);
  const [hata, setHata] = useState("");
  const [yapildi, setYapildi] = useState<number[]>([]);

  async function calistir() {
    setYukleniyor(true);
    setHata("");
    const kontrol = new AbortController();
    const zaman = setTimeout(() => kontrol.abort(), 60000);
    try {
      const r = await fetch("/api/analiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ilanId }),
        signal: kontrol.signal,
      });
      let d: (Partial<RiskSonucu> & { hata?: string }) | null = null;
      try {
        d = await r.json();
      } catch {
        d = null;
      }
      if (!r.ok || !d || !Array.isArray(d.bulgular) || !d.gosterge) {
        throw new Error(d?.hata || `Sunucu hatası (HTTP ${r.status}). Terminaldeki hata mesajına bakın.`);
      }
      setSonuc(d as RiskSonucu);
      setYapildi([]);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        setHata("Analiz zaman aşımına uğradı. Lütfen tekrar deneyin.");
      } else {
        setHata(e instanceof Error ? e.message : "Bilinmeyen bir hata oluştu.");
      }
    } finally {
      clearTimeout(zaman);
      setYukleniyor(false);
    }
  }

  const toggle = (i: number) => setYapildi((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  const genel = sonuc ? ton(sonuc.genelSeviye) : null;
  const g = sonuc?.gosterge;

  return (
    <section className="rounded-3xl bg-slate-50 p-5 sm:p-6 ring-1 ring-slate-100 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Risk değerlendirmesi</h2>
          <p className="mt-1 text-sm text-slate-500">
            {sonuc
              ? sonuc.yontem === "yapay-zeka"
                ? "Veriye dayalı bulgular · özet yapay zeka ile yazıldı"
                : "Veriye dayalı kural tabanlı analiz"
              : "Fiyat, tapu kaydı ve nitelik uyumunu emsal ve TKGM verisiyle kontrol eder."}
          </p>
        </div>
        <button
          onClick={calistir}
          disabled={yukleniyor}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        >
          {yukleniyor && <Spinner />}
          {yukleniyor ? "Analiz ediliyor..." : sonuc ? "Yeniden analiz et" : "Risk analizi yap"}
        </button>
      </div>

      {hata && (
        <div className="mt-5 flex items-start justify-between gap-4 rounded-2xl bg-rose-50 p-4 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
          <span>{hata}</span>
          <button onClick={calistir} disabled={yukleniyor} className="shrink-0 font-semibold underline underline-offset-2">
            Tekrar dene
          </button>
        </div>
      )}

      {sonuc && genel && g && (
        <div className="mt-6 space-y-8">
          {sonuc.uyari && (
            <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
              <span aria-hidden="true">⚠️</span>
              <p>{sonuc.uyari}</p>
            </div>
          )}

          {/* Özet + gösterge değer */}
          <div className={"rounded-2xl bg-gradient-to-br to-white p-5 shadow-sm ring-1 ring-slate-100 " + genel.yuzey}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="text-xs font-medium text-slate-500">Veriye dayalı ön seviye</div>
              <Kapsul seviye={sonuc.genelSeviye} />
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">{sonuc.ozet}</p>

            <dl className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-100">
                <dt className="text-xs text-slate-500">İstenen fiyat</dt>
                <dd className="mt-1 text-lg font-bold tracking-tight text-slate-900">{tl(g.istenenFiyat)}</dd>
                <div className="text-[11px] text-slate-400">{tl(g.istenenBirim)}/m²</div>
              </div>
              <div className="rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-100">
                <dt className="text-xs text-slate-500">{g.guvenilir ? "Emsal gösterge değeri" : "Tahmini gösterge değer"}</dt>
                <dd className="mt-1 text-lg font-bold tracking-tight text-slate-900">
                  {g.gostergeDeger !== null ? tl(g.gostergeDeger) : "—"}
                </dd>
                <div className="text-[11px] text-slate-400">
                  {g.aralikMin !== null && g.aralikMax !== null
                    ? `Aralık: ${tl(g.aralikMin)} – ${tl(g.aralikMax)}`
                    : "Emsal yetersiz"}
                </div>
              </div>
              <div className="rounded-xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-100">
                <dt className="text-xs text-slate-500">Fark</dt>
                <dd
                  className={
                    "mt-1 text-lg font-bold tracking-tight " +
                    (g.fark === null || !g.guvenilir ? "text-slate-400" : g.fark > 0 ? "text-rose-600" : "text-emerald-600")
                  }
                >
                  {g.fark === null ? "—" : (g.fark > 0 ? "+" : "−") + tl(Math.abs(g.fark))}
                </dd>
                <div className="text-[11px] text-slate-400">
                  {g.sapmaYuzde !== null ? `${g.sapmaYuzde > 0 ? "+" : ""}${g.sapmaYuzde.toLocaleString("tr-TR")}% · ` : ""}
                  {g.sapmaEtiketi ? g.sapmaEtiketi : g.guvenilir ? "güvenilir emsal" : "güvenilir değil"}
                </div>
              </div>
            </dl>

            {g.kademeNotu && (
              <p className="mt-4 rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-sky-900 ring-1 ring-inset ring-sky-200">
                Not: {g.kademeNotu}.
              </p>
            )}

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              {sonuc.kapsam.toplam} kriterin {sonuc.kapsam.degerlendirilen}&apos;i veriyle değerlendirildi · {sonuc.kapsam.bekleyen} doğrulama adımı bekliyor.
              Takyidat, orman/mera/SİT ve kamulaştırma kayıtları sorgulanmadığı için bu seviye risk bulunmadığı anlamına gelmez.
            </p>
          </div>

          {/* Bulgular */}
          <div>
            <h3 className="mb-3 text-sm font-semibold text-slate-700">Bulgular</h3>
            <div className="space-y-3">
              {sonuc.bulgular.map((b) => (
                <BulguKarti key={b.kategori} b={b} />
              ))}
            </div>
          </div>

          {/* Doğrulama yol haritası */}
          <div>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-700">Doğrulama yol haritası</h3>
              <span className="text-xs text-slate-400">
                {yapildi.length}/{sonuc.adimlar.length} adım işaretlendi · tamamladıklarınızı işaretleyin
              </span>
            </div>
            <ol className="space-y-3">
              {sonuc.adimlar.map((a: Adim, i: number) => {
                const bitti = yapildi.includes(i);
                return (
                  <li
                    key={a.baslik}
                    className={
                      "flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition " +
                      (bitti ? "opacity-60" : "hover:shadow-md")
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggle(i)}
                      aria-pressed={bitti}
                      aria-label={bitti ? "İşareti kaldır" : "Tamamlandı olarak işaretle"}
                      className={
                        "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1 ring-inset transition " +
                        (bitti ? "bg-emerald-500 text-white ring-emerald-500" : "bg-white text-transparent ring-slate-300 hover:ring-slate-400")
                      }
                    >
                      ✓
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className={"text-sm font-semibold tracking-tight text-slate-900 " + (bitti ? "line-through" : "")}>{a.baslik}</h4>
                        <span
                          className={
                            "rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset " +
                            (a.oncelik === "öncelikli" ? "bg-rose-50 text-rose-700 ring-rose-600/20" : "bg-slate-100 text-slate-600 ring-slate-500/20")
                          }
                        >
                          {a.oncelik === "öncelikli" ? "Öncelikli" : "Önerilir"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        <span className="font-medium text-slate-600">Nereden:</span> {a.kurum}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{a.neden}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Ön değerlendirmedir, yatırım veya hukuki tavsiye değildir. Fiyat hesabı şu an test emsal verisine dayanır. Tapu, imar ve kısıtları resmi kurumlardan doğrulayın.
          </p>
        </div>
      )}
    </section>
  );
}
