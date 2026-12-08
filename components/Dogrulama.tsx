"use client";
import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { cikis } from "@/lib/oturum";
import { telefonNormalize } from "@/lib/telefon";

type Props = { maske: string | null; donus: string };
type Yuk = "" | "gonder" | "dogrula";
type Kutular = { current: (HTMLInputElement | null)[] };

const BOS = ["", "", "", "", "", ""];
const girdi =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 transition focus:border-[#16a34a] focus:outline-none focus:ring-2 focus:ring-[#22c55e]/40";
const yesilBtn =
  "w-full rounded-xl bg-[#16a34a] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803d] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60";

const sureYaz = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function KodKutulari({
  deger,
  onChange,
  kutular,
  devre,
  hataVar,
}: {
  deger: string[];
  onChange: (d: string[]) => void;
  kutular: Kutular;
  devre: boolean;
  hataVar: boolean;
}) {
  function yaz(i: number, ham: string) {
    let r = ham.replace(/\D/g, "");
    const y = [...deger];
    if (!r) {
      y[i] = "";
      onChange(y);
      return;
    }
    if (r.length === 2 && deger[i] && r.startsWith(deger[i])) r = r[1];
    r.slice(0, 6 - i)
      .split("")
      .forEach((c, k) => {
        y[i + k] = c;
      });
    onChange(y);
    kutular.current[Math.min(i + r.length, 5)]?.focus();
  }

  function tus(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !deger[i] && i > 0) kutular.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) kutular.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) kutular.current[i + 1]?.focus();
  }

  function yapistir(e: ClipboardEvent<HTMLDivElement>) {
    const r = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!r) return;
    e.preventDefault();
    const y = [...BOS];
    r.split("").forEach((c, k) => {
      y[k] = c;
    });
    onChange(y);
    kutular.current[Math.min(r.length, 5)]?.focus();
  }

  return (
    <div className="flex justify-center gap-2" onPaste={yapistir}>
      {deger.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            kutular.current[i] = el;
          }}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={6}
          value={d}
          disabled={devre}
          onChange={(e) => yaz(i, e.target.value)}
          onKeyDown={(e) => tus(i, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`${i + 1}. hane`}
          className={
            "h-12 w-11 rounded-xl border bg-white text-center text-xl font-bold text-slate-900 transition focus:outline-none focus:ring-2 sm:h-14 sm:w-12 " +
            (hataVar
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-300/50"
              : "border-slate-300 focus:border-[#16a34a] focus:ring-[#22c55e]/40")
          }
        />
      ))}
    </div>
  );
}

export default function Dogrulama({ maske, donus }: Props) {
  const router = useRouter();
  const { update } = useSession();
  const [asama, setAsama] = useState<"hazir" | "kod">("hazir");
  const [hedefMaske, setHedefMaske] = useState(maske);
  const [telefon, setTelefon] = useState("");
  const [rakamlar, setRakamlar] = useState<string[]>(BOS);
  const [bitisAt, setBitisAt] = useState(0);
  const [yenidenAt, setYenidenAt] = useState(0);
  const [simdi, setSimdi] = useState(0);
  const [hata, setHata] = useState("");
  const [devKod, setDevKod] = useState("");
  const [yuk, setYuk] = useState<Yuk>("");
  const kutular = useRef<(HTMLInputElement | null)[]>([]);

  // Geri sayım: bitiş zamanından hesaplanır, sekme arka planda yavaşlasa da sapmaz
  useEffect(() => {
    if (asama !== "kod") return;
    setSimdi(Date.now());
    const t = setInterval(() => setSimdi(Date.now()), 500);
    return () => clearInterval(t);
  }, [asama]);

  const kalan = Math.max(0, Math.ceil((bitisAt - simdi) / 1000));
  const yenidenKalan = Math.max(0, Math.ceil((yenidenAt - simdi) / 1000));

  async function bitir() {
    const s = await update();
    if (!s?.user?.mfaOk) {
      setHata("Doğrulama tamamlandı ancak oturum güncellenemedi. Tekrar \"Doğrula\" düğmesine basın.");
      return;
    }
    router.replace(donus);
    router.refresh();
  }

  async function gonder() {
    setHata("");
    let govde: { telefon?: string } = {};
    if (!maske) {
      const t = telefonNormalize(telefon);
      if (!t) return setHata("Geçerli bir cep telefonu girin (ör. 0555 123 45 67).");
      govde = { telefon: t };
    }
    setYuk("gonder");
    try {
      const r = await fetch("/api/hesap/2fa/gonder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(govde),
      });
      const d = (await r.json().catch(() => null)) as {
        ok?: boolean;
        zaten?: boolean;
        hata?: string;
        bekleSn?: number;
        maske?: string;
        sure?: number;
        yenidenSn?: number;
        devKod?: string;
      } | null;
      if (!r.ok || !d) {
        setHata(d?.hata ?? "Kod gönderilemedi.");
        if (d?.bekleSn) {
          setYenidenAt(Date.now() + d.bekleSn * 1000);
          setSimdi(Date.now());
        }
        return;
      }
      if (d.zaten) {
        await bitir();
        return;
      }
      const t = Date.now();
      setHedefMaske(d.maske ?? maske);
      setBitisAt(t + (d.sure ?? 180) * 1000);
      setYenidenAt(t + (d.yenidenSn ?? 30) * 1000);
      setSimdi(t);
      setDevKod(d.devKod ?? "");
      setRakamlar(BOS);
      setAsama("kod");
      setTimeout(() => kutular.current[0]?.focus(), 50);
    } catch {
      setHata("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
    } finally {
      setYuk("");
    }
  }

  async function dogrula() {
    const kod = rakamlar.join("");
    if (kod.length !== 6) return setHata("6 haneli kodu eksiksiz girin.");
    if (kalan === 0) return setHata("Kodun süresi doldu. Yeni kod isteyin.");
    setHata("");
    setYuk("dogrula");
    try {
      const r = await fetch("/api/hesap/2fa/dogrula", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kod }),
      });
      const d = (await r.json().catch(() => null)) as { hata?: string; kod?: string } | null;
      if (!r.ok) {
        setHata(d?.hata ?? "Kod doğrulanamadı.");
        if (d?.kod === "limit" || d?.kod === "sure") setBitisAt(0);
        setRakamlar(BOS);
        setTimeout(() => kutular.current[0]?.focus(), 50);
        return;
      }
      await bitir();
    } catch {
      setHata("Sunucuya ulaşılamadı. Lütfen tekrar deneyin.");
    } finally {
      setYuk("");
    }
  }

  async function baskaHesap() {
    await cikis();
    router.push("/giris");
    router.refresh();
  }

  const doldu = kalan === 0;

  return (
    <section className="px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 px-6 py-6 text-white sm:px-8">
          <div className="text-2xl font-extrabold leading-none tracking-tight">
            <span>TAPU</span>
            <span className="text-[#22c55e]">cepte</span>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#22c55e]/15 ring-1 ring-[#22c55e]/40">
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#22c55e]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">İki adımlı doğrulama</h1>
              <p className="text-sm text-slate-300">Hesabınızı SMS koduyla güvene alın.</p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {asama === "hazir" ? (
            <div className="space-y-4">
              {maske ? (
                <p className="text-sm leading-relaxed text-slate-600">
                  Kayıtlı numaranıza <span className="font-semibold text-slate-900">{maske}</span> 6 haneli bir doğrulama kodu göndereceğiz.
                </p>
              ) : (
                <div>
                  <p className="mb-3 text-sm leading-relaxed text-slate-600">
                    Hesabınızda kayıtlı telefon yok. Cep telefonunuzu girin; kodu doğrulayınca hesabınıza kaydedilir.
                  </p>
                  <label htmlFor="dg-tel" className="mb-1.5 block text-xs font-semibold text-slate-600">
                    Cep telefonu
                  </label>
                  <div className="flex gap-2">
                    <span className="flex items-center rounded-xl bg-slate-100 px-3 text-sm font-semibold text-slate-600">+90</span>
                    <input
                      id="dg-tel"
                      type="tel"
                      inputMode="tel"
                      className={girdi}
                      value={telefon}
                      onChange={(e) => setTelefon(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && void gonder()}
                      placeholder="555 123 45 67"
                      autoComplete="tel-national"
                      maxLength={20}
                      autoFocus
                    />
                  </div>
                </div>
              )}
              <button type="button" onClick={() => void gonder()} disabled={yuk === "gonder"} className={yesilBtn}>
                {yuk === "gonder" ? "Gönderiliyor..." : "Kodu SMS ile gönder"}
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void dogrula();
              }}
              className="space-y-5"
            >
              <p className="text-center text-sm leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-900">{hedefMaske}</span> numarasına gönderilen 6 haneli kodu girin.
              </p>

              {devKod && (
                <p className="rounded-xl bg-amber-50 p-3 text-center text-xs leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-200">
                  Test modu: SMS gönderilmedi, kod sunucu konsoluna da yazıldı.
                  <br />
                  Kod: <span className="text-base font-bold tracking-widest">{devKod}</span>
                </p>
              )}

              <KodKutulari deger={rakamlar} onChange={setRakamlar} kutular={kutular} devre={yuk === "dogrula" || doldu} hataVar={!!hata} />

              <p
                role="timer"
                className={
                  "text-center text-sm font-semibold " + (doldu ? "text-rose-600" : kalan <= 30 ? "text-amber-600" : "text-slate-600")
                }
              >
                {doldu ? "Kodun süresi doldu" : `Kodun geçerlilik süresi ${sureYaz(kalan)}`}
              </p>

              <button type="submit" disabled={yuk === "dogrula" || doldu || rakamlar.join("").length !== 6} className={yesilBtn}>
                {yuk === "dogrula" ? "Doğrulanıyor..." : "Doğrula"}
              </button>

              <button
                type="button"
                onClick={() => void gonder()}
                disabled={yenidenKalan > 0 || yuk === "gonder"}
                className="w-full rounded-xl border-2 border-[#16a34a] py-3 text-sm font-semibold text-[#16a34a] transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-transparent"
              >
                {yuk === "gonder"
                  ? "Gönderiliyor..."
                  : yenidenKalan > 0
                    ? `Kodu tekrar gönder (${yenidenKalan} sn)`
                    : "Kodu tekrar gönder"}
              </button>
            </form>
          )}

          {hata && (
            <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
              {hata}
            </p>
          )}

          <button
            type="button"
            onClick={() => void baskaHesap()}
            className="mt-6 block w-full text-center text-sm font-medium text-slate-500 transition hover:text-slate-800 hover:underline"
          >
            Farklı bir hesapla giriş yap
          </button>
        </div>
      </div>
    </section>
  );
}
