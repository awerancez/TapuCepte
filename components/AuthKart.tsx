"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  kayitOl,
  girisYap,
  demoGiris,
  sosyalGiris,
  epostaGecerli,
  epostaKayitli,
  sifreSifirlamaIste,
  sifreGuncelle,
} from "@/lib/oturum";
import QrKod from "@/components/auth/QrKod";
import BilgiModal from "@/components/auth/BilgiModal";
import { BILGI, type BilgiKodu } from "@/components/auth/bilgiIcerik";
import { GoogleIkon, GozIkon, KureIkon } from "@/components/auth/Ikonlar";

type Gorunum = "giris" | "kayit" | "detay" | "unuttum";
type Props = { baslangic: "giris" | "kayit"; onBasari: () => void; onKapat?: () => void };

const girdi =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/30";
const etiket = "mb-1.5 block text-xs font-semibold text-slate-600";
const anaBtn =
  "w-full rounded-xl bg-blue-700 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60";
const ikincilBtn =
  "w-full rounded-xl border-2 border-blue-700 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50";
const sosyalBtn =
  "flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60";
const linkBtn = "font-semibold text-blue-700 transition hover:text-blue-900 hover:underline";

function Ayirac({ metin }: { metin: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
      <span className="h-px flex-1 bg-slate-200" />
      {metin}
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

function Hata({ mesaj }: { mesaj: string }) {
  if (!mesaj) return null;
  return (
    <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
      {mesaj}
    </p>
  );
}

function SifreAlani(p: {
  id: string;
  deger: string;
  onChange: (v: string) => void;
  goster: boolean;
  onToggle: () => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <input
        id={p.id}
        name={p.id + "_no_fill"}
        type={p.goster ? "text" : "password"}
        className={girdi + " pr-12"}
        value={p.deger}
        onChange={(e) => p.onChange(e.target.value)}
        autoComplete="one-time-code"
        placeholder={p.placeholder}
        maxLength={64}
      />
      <button
        type="button"
        onClick={p.onToggle}
        aria-label={p.goster ? "Şifreyi gizle" : "Şifreyi göster"}
        aria-pressed={p.goster}
        className="absolute inset-y-0 right-2 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
      >
        <GozIkon acik={p.goster} className="h-5 w-5" />
      </button>
    </div>
  );
}

function GoogleSatir({
  fiil,
  yuk,
  onSec,
}: {
  fiil: "giriş yap" | "hesap aç";
  yuk: boolean;
  onSec: () => void;
}) {
  return (
    <button type="button" disabled={yuk} onClick={onSec} className={sosyalBtn}>
      <GoogleIkon className="h-5 w-5 shrink-0" />
      Google ile {fiil}
    </button>
  );
}

function OturumCheck({ deger, onChange }: { deger: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
      <input
        type="checkbox"
        checked={deger}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 accent-blue-700"
      />
      Oturum açık kalsın
    </label>
  );
}

function AuthAlt({ onBilgi }: { onBilgi: (k: BilgiKodu) => void }) {
  const kucuk = "font-medium transition hover:text-blue-700 hover:underline";
  return (
    <div className="mt-3 rounded-2xl bg-white/95 px-4 py-3 text-center text-xs text-slate-500 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <button type="button" onClick={() => onBilgi("sozlesme")} className={kucuk}>
          Bireysel Hesap Sözleşmesi
        </button>
        <span aria-hidden="true" className="text-slate-300">|</span>
        <button type="button" onClick={() => onBilgi("kvkk")} className={kucuk}>
          KVKK Aydınlatma Metni
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3">
        <button type="button" onClick={() => onBilgi("yardim")} className={kucuk}>
          TapuCepte Yardım Merkezi
        </button>
        <button type="button" onClick={() => onBilgi("destek")} className={kucuk}>
          7/24 Destek Hattı
        </button>
        <span className="inline-flex items-center gap-1.5 font-medium" title="Şimdilik yalnızca Türkçe">
          <KureIkon className="h-4 w-4" />
          Dil: Türkçe
        </span>
      </div>
    </div>
  );
}

export default function AuthKart({ baslangic, onBasari, onKapat }: Props) {
  const [gorunum, setGorunum] = useState<Gorunum>(baslangic);
  const [formKey, setFormKey] = useState(0);
  const [kurumsal, setKurumsal] = useState(false);
  const [eposta, setEposta] = useState("");
  const [sifre, setSifre] = useState("");
  const [yeniSifre, setYeniSifre] = useState("");
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState("");
  const [goster, setGoster] = useState(false);
  const [kalici, setKalici] = useState(true);
  const [ad, setAd] = useState("");
  const [telefon, setTelefon] = useState("");
  const [firma, setFirma] = useState("");
  const [yetkiNo, setYetkiNo] = useState("");
  const [hata, setHata] = useState("");
  const [yuk, setYuk] = useState(false);
  const [dogrulananEposta, setDogrulananEposta] = useState("");
  const [sifreDegisti, setSifreDegisti] = useState(false);
  const [bilgi, setBilgi] = useState<BilgiKodu | null>(null);
  const [qrSeed, setQrSeed] = useState(1);
  const [qrMesaj, setQrMesaj] = useState("");

  const bildirZamani = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const qrZamani = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setGorunum(baslangic);
    setEposta("");
    setSifre("");
    setAd("");
    setTelefon("");
    setFirma("");
    setYetkiNo("");
    setYeniSifre("");
    setYeniSifreTekrar("");
    setDogrulananEposta("");
    setSifreDegisti(false);
    setHata("");
    setGoster(false);
    setFormKey((k) => k + 1);
  }, [baslangic]);

  useEffect(
    () => () => {
      clearTimeout(bildirZamani.current);
      clearTimeout(qrZamani.current);
    },
    []
  );

  const bilgiKapat = useCallback(() => setBilgi(null), []);

  function formuTemizle() {
    setEposta("");
    setSifre("");
    setAd("");
    setTelefon("");
    setFirma("");
    setYetkiNo("");
    setYeniSifre("");
    setYeniSifreTekrar("");
    setDogrulananEposta("");
    setSifreDegisti(false);
    setHata("");
    setGoster(false);
    setFormKey((k) => k + 1);
  }

  function gec(g: Gorunum, epostaKorusun = false) {
    const mevcutEposta = epostaKorusun ? eposta : "";
    formuTemizle();
    if (epostaKorusun) setEposta(mevcutEposta);
    if (g !== "kayit" && g !== "detay") setKurumsal(false);
    setGorunum(g);
  }

  function bildir(mesaj: string) {
    clearTimeout(bildirZamani.current);
    setQrMesaj(mesaj);
    bildirZamani.current = setTimeout(() => setQrMesaj(""), 2800);
  }

  async function girisGonder(e: FormEvent) {
    e.preventDefault();
    setHata("");
    setYuk(true);
    try {
      const s = await girisYap(eposta, sifre, kalici);
      if (!s.ok) {
        setHata(s.hata);
        return;
      }
      formuTemizle();
      onBasari();
    } catch {
      setHata("Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setYuk(false);
    }
  }

  async function googleBaslat() {
    setHata("");
    setYuk(true);
    try {
      const s = await sosyalGiris("google", kalici);
      if (!s.ok) {
        setHata(s.hata);
      }
    } catch {
      setHata("Google ile giriş başlatılamadı.");
    } finally {
      setYuk(false);
    }
  }

  async function demo() {
    setHata("");
    setYuk(true);
    try {
      const s = await demoGiris(kalici);
      if (!s.ok) {
        setHata(s.hata);
        return;
      }
      formuTemizle();
      onBasari();
    } catch {
      setHata("Demo girişi yapılamadı.");
    } finally {
      setYuk(false);
    }
  }

  function qrYenile() {
    setQrSeed((s) => s + 1);
    bildir("QR kod yenilendi");
  }

  function qrOnay() {
    bildir("Telefonunuzda onaylandı, giriş yapılıyor...");
    clearTimeout(qrZamani.current);
    qrZamani.current = setTimeout(() => {
      void demo();
    }, 900);
  }

  function ilerle(e: FormEvent) {
    e.preventDefault();
    setHata("");
    const m = eposta.trim().toLowerCase();
    if (!epostaGecerli(m)) {
      setHata("Geçerli bir e-posta adresi girin.");
      return;
    }
    if (epostaKayitli(m)) {
      setHata("Bu e-posta ile zaten bir hesap var. Giriş yapmayı deneyin.");
      return;
    }
    setAd("");
    setTelefon("");
    setFirma("");
    setYetkiNo("");
    setSifre("");
    setGoster(false);
    setFormKey((k) => k + 1);
    setGorunum("detay");
  }

  async function kayitGonder(e: FormEvent) {
    e.preventDefault();
    setHata("");
    setYuk(true);
    try {
      const s = await kayitOl({
        ad,
        eposta,
        telefon,
        sifre,
        kalici,
        kurumsal: kurumsal ? { firma, yetkiBelgeNo: yetkiNo } : undefined,
      });
      if (!s.ok) {
        setHata(s.hata);
        return;
      }
      formuTemizle();
      onBasari();
    } catch {
      setHata("Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setYuk(false);
    }
  }

  async function unuttumEpostaDogrula(e: FormEvent) {
    e.preventDefault();
    setHata("");
    setYuk(true);
    try {
      const s = await sifreSifirlamaIste(eposta);
      if (!s.ok) {
        setHata(s.hata);
        return;
      }
      setDogrulananEposta(eposta.trim().toLowerCase());
      setYeniSifre("");
      setYeniSifreTekrar("");
      setFormKey((k) => k + 1);
    } finally {
      setYuk(false);
    }
  }

  async function yeniSifreKaydet(e: FormEvent) {
    e.preventDefault();
    setHata("");
    if (yeniSifre.length < 8) {
      setHata("Yeni şifre en az 8 karakter olmalı.");
      return;
    }
    if (yeniSifre !== yeniSifreTekrar) {
      setHata("Girdiğiniz şifreler birbiriyle eşleşmiyor.");
      return;
    }
    setYuk(true);
    try {
      const s = await sifreGuncelle(dogrulananEposta, yeniSifre);
      if (!s.ok) {
        setHata(s.hata);
        return;
      }
      setSifre("");
      setYeniSifre("");
      setYeniSifreTekrar("");
      setSifreDegisti(true);
    } finally {
      setYuk(false);
    }
  }

  const baslik =
    gorunum === "giris"
      ? { t: "Tekrar hoş geldiniz", a: "İlan vermek ve ilanlarınızı yönetmek için giriş yapın." }
      : gorunum === "kayit"
        ? kurumsal
          ? { t: "Kurumsal hesap aç", a: "Emlak ofisleri ve kurumsal kullanıcılar için üyelik." }
          : { t: "Hesap aç", a: "Ücretsiz hesap açın, ilanlarınızı yönetin." }
        : gorunum === "detay"
          ? { t: "Hesap bilgileriniz", a: "Son adım: bilgilerinizi tamamlayın." }
          : { t: "Şifremi unuttum", a: "Kayıtlı e-posta adresinizi doğrulayıp yeni şifrenizi belirleyin." };

  const genis = gorunum === "giris";
  const kisaEposta = eposta.trim().toLowerCase();

  return (
    <div className={"mx-auto w-full " + (genis ? "max-w-3xl" : "max-w-md")} onClick={(e) => e.stopPropagation()}>
      <div className="overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="relative bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 px-6 py-6 text-white sm:px-8">
          {onKapat && (
            <button
              type="button"
              onClick={onKapat}
              aria-label="Kapat"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lg font-bold text-white hover:bg-white/20"
            >
              ✕
            </button>
          )}
          <div className="pr-10">
            <div className="text-2xl font-extrabold leading-none tracking-tight">
              <span>TAPU</span>
              <span className="text-[#22c55e]">cepte</span>
            </div>
            <h2 className="mt-4 text-xl font-semibold tracking-tight">{baslik.t}</h2>
            <p className="mt-1 text-sm text-slate-300">{baslik.a}</p>
          </div>
        </div>

        {/* ---------- GİRİŞ ---------- */}
        {gorunum === "giris" && (
          <div className="flex flex-col md:flex-row">
            <div className="min-w-0 flex-1 p-6 sm:p-8">
              <form key={`giris-${formKey}`} onSubmit={girisGonder} noValidate autoComplete="off" className="space-y-4">
                <div>
                  <label htmlFor="auth-eposta" className={etiket}>E-posta</label>
                  <input
                    id="auth-eposta"
                    name={`eposta_${formKey}`}
                    type="email"
                    className={girdi}
                    value={eposta}
                    onChange={(e) => setEposta(e.target.value)}
                    autoComplete="one-time-code"
                    placeholder="ornek@eposta.com"
                    maxLength={120}
                    autoFocus
                  />
                </div>
                <div>
                  <label htmlFor="auth-sifre" className={etiket}>Şifre</label>
                  <SifreAlani
                    id={`auth-sifre-${formKey}`}
                    deger={sifre}
                    onChange={setSifre}
                    goster={goster}
                    onToggle={() => setGoster((g) => !g)}
                    placeholder="Şifreniz"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <OturumCheck deger={kalici} onChange={setKalici} />
                  <button type="button" onClick={() => gec("unuttum")} className={"text-sm " + linkBtn}>
                    Şifremi unuttum
                  </button>
                </div>
                <Hata mesaj={hata} />
                <button type="submit" disabled={yuk} className={anaBtn}>
                  {yuk ? "Giriş yapılıyor..." : "E-posta ile giriş yap"}
                </button>
              </form>

              <Ayirac metin="veya" />
              <GoogleSatir fiil="giriş yap" yuk={yuk} onSec={googleBaslat} />

              <div className="mt-6 border-t border-slate-200 pt-5 text-center">
                <p className="mb-3 text-sm font-semibold text-slate-700">Henüz hesabın yok mu?</p>
                <button type="button" onClick={() => gec("kayit")} className={ikincilBtn}>
                  Hesap aç
                </button>
                <button
                  type="button"
                  disabled={yuk}
                  onClick={demo}
                  className="mt-3 w-full rounded-xl border border-dashed border-slate-300 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Demo Kullanıcı ile Giriş Yap
                </button>
              </div>
            </div>

            <div className="h-px bg-slate-200 md:h-auto md:w-px" aria-hidden="true" />

            <div className="flex flex-col items-center justify-center p-6 text-center sm:p-8 md:w-72">
              <button
                type="button"
                onClick={qrYenile}
                aria-label="QR kodu yenile"
                className="group relative rounded-2xl bg-white p-3 ring-1 ring-slate-200 transition hover:shadow-md hover:ring-blue-400"
              >
                <QrKod seed={qrSeed} className="h-44 w-44" />
                <span className="pointer-events-none absolute inset-3 hidden items-center justify-center rounded-lg bg-white/85 px-3 text-xs font-semibold text-slate-700 group-hover:flex group-focus-visible:flex">
                  Yenilemek için tıklayın
                </span>
              </button>
              <h3 className="mt-5 text-base font-semibold text-slate-900">QR ile giriş yap</h3>
              <p className="mt-1 text-sm text-slate-500">Telefonunuzun kamerasıyla QR kodu tarayın.</p>
              <p role="status" aria-live="polite" className="mt-3 min-h-[1.25rem] text-xs font-semibold text-emerald-600">
                {qrMesaj}
              </p>
              <button type="button" onClick={qrOnay} className={"mt-1 text-xs " + linkBtn}>
                Mobil uygulamada onayla
              </button>
            </div>
          </div>
        )}

        {/* ---------- KAYIT: adım 1 ---------- */}
        {gorunum === "kayit" && (
          <div className="p-6 sm:p-8">
            <form key={`kayit-${formKey}`} onSubmit={ilerle} noValidate autoComplete="off" className="space-y-4">
              <div>
                <label htmlFor="auth-kayit-eposta" className={etiket}>E-posta</label>
                <input
                  id="auth-kayit-eposta"
                  name={`kayit_eposta_${formKey}`}
                  type="email"
                  className={girdi}
                  value={eposta}
                  onChange={(e) => setEposta(e.target.value)}
                  autoComplete="one-time-code"
                  placeholder="ornek@eposta.com"
                  maxLength={120}
                  autoFocus
                />
              </div>
              {kurumsal && (
                <p className="rounded-xl bg-blue-50 p-3 text-xs leading-relaxed text-blue-900 ring-1 ring-inset ring-blue-100">
                  Kurumsal üyelik: firma bilgileri bir sonraki adımda istenecek.
                </p>
              )}
              <Hata mesaj={hata} />
              <button type="submit" className={anaBtn}>
                E-posta ile hesap aç
              </button>
            </form>

            <Ayirac metin="veya" />
            <GoogleSatir fiil="hesap aç" yuk={yuk} onSec={googleBaslat} />

            <div className="mt-6 space-y-2 border-t border-slate-200 pt-5 text-sm">
              <button
                type="button"
                onClick={() => {
                  setKurumsal((k) => !k);
                  formuTemizle();
                }}
                className={"flex w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-left " + linkBtn}
              >
                <span>{kurumsal ? "Bireysel hesap aç" : "Emlak Ofisi / Kurumsal hesap aç"}</span>
                <span aria-hidden="true">›</span>
              </button>
              <button
                type="button"
                onClick={() => gec("giris")}
                className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-left font-semibold text-slate-700 transition hover:text-blue-800"
              >
                <span>Zaten hesabın var mı? Giriş yap</span>
                <span aria-hidden="true">›</span>
              </button>
            </div>
          </div>
        )}

        {/* ---------- KAYIT: adım 2 ---------- */}
        {gorunum === "detay" && (
          <div className="p-6 sm:p-8">
            <button type="button" onClick={() => gec("kayit", true)} className={"mb-4 text-sm " + linkBtn}>
              ← E-postayı değiştir
            </button>
            <p className="mb-4 break-all rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
              E-posta: <span className="font-semibold text-slate-900">{kisaEposta}</span>
            </p>
            <form key={`detay-${formKey}`} onSubmit={kayitGonder} noValidate autoComplete="off" className="space-y-4">
              {kurumsal && (
                <>
                  <div>
                    <label htmlFor="auth-firma" className={etiket}>Emlak ofisi / firma adı</label>
                    <input
                      id="auth-firma"
                      name={`firma_${formKey}`}
                      className={girdi}
                      value={firma}
                      onChange={(e) => setFirma(e.target.value)}
                      autoComplete="one-time-code"
                      placeholder="ör. Örnek Emlak"
                      maxLength={80}
                      autoFocus
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-yetki" className={etiket}>Yetki belge no (isteğe bağlı)</label>
                    <input
                      id="auth-yetki"
                      name={`yetki_${formKey}`}
                      className={girdi}
                      value={yetkiNo}
                      onChange={(e) => setYetkiNo(e.target.value)}
                      autoComplete="one-time-code"
                      maxLength={30}
                    />
                  </div>
                </>
              )}
              <div>
                <label htmlFor="auth-ad" className={etiket}>Ad Soyad</label>
                <input
                  id="auth-ad"
                  name={`ad_${formKey}`}
                  className={girdi}
                  value={ad}
                  onChange={(e) => setAd(e.target.value)}
                  autoComplete="one-time-code"
                  placeholder="Ahmet Yılmaz"
                  maxLength={80}
                  autoFocus={!kurumsal}
                />
              </div>
              <div>
                <label htmlFor="auth-tel" className={etiket}>Telefon</label>
                <input
                  id="auth-tel"
                  name={`tel_${formKey}`}
                  type="tel"
                  inputMode="tel"
                  className={girdi}
                  value={telefon}
                  onChange={(e) => setTelefon(e.target.value)}
                  autoComplete="one-time-code"
                  placeholder="0555 123 45 67"
                  maxLength={30}
                />
              </div>
              <div>
                <label htmlFor="auth-kayit-sifre" className={etiket}>Şifre</label>
                <SifreAlani
                  id={`auth-kayit-sifre-${formKey}`}
                  deger={sifre}
                  onChange={setSifre}
                  goster={goster}
                  onToggle={() => setGoster((g) => !g)}
                  placeholder="En az 8 karakter"
                />
              </div>
              <OturumCheck deger={kalici} onChange={setKalici} />
              <Hata mesaj={hata} />
              <button type="submit" disabled={yuk} className={anaBtn}>
                {yuk ? "Hesap oluşturuluyor..." : "Hesabı oluştur"}
              </button>
            </form>
            <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-400">
              Hesabı oluşturarak{" "}
              <button type="button" onClick={() => setBilgi("sozlesme")} className="font-medium text-blue-700 hover:underline">
                Bireysel Hesap Sözleşmesi
              </button>{" "}
              ve{" "}
              <button type="button" onClick={() => setBilgi("kvkk")} className="font-medium text-blue-700 hover:underline">
                KVKK Aydınlatma Metni
              </button>
              &apos;ni okuduğunuzu kabul etmiş olursunuz.
            </p>
          </div>
        )}

        {/* ---------- ŞİFREMİ UNUTTUM ---------- */}
        {gorunum === "unuttum" && (
          <div className="p-6 sm:p-8">
            {sifreDegisti ? (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl text-emerald-600 ring-1 ring-emerald-200">
                  ✓
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">Şifreniz güncellendi</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  <span className="break-all font-semibold text-slate-900">{dogrulananEposta}</span> hesabı için yeni
                  şifreniz kaydedildi.
                </p>
                <button type="button" onClick={() => gec("giris")} className={anaBtn + " mt-6"}>
                  Yeni şifreyle giriş yap
                </button>
              </div>
            ) : dogrulananEposta ? (
              <form key={`unuttum-sifre-${formKey}`} onSubmit={yeniSifreKaydet} noValidate autoComplete="off" className="space-y-4">
                <p className="rounded-xl bg-blue-50 px-4 py-3 text-xs text-blue-900 ring-1 ring-inset ring-blue-100">
                  Doğrulanan hesap: <span className="font-semibold">{dogrulananEposta}</span>
                </p>
                <div>
                  <label htmlFor="yeni-sifre" className={etiket}>Yeni Şifre</label>
                  <SifreAlani
                    id={`yeni-sifre-${formKey}`}
                    deger={yeniSifre}
                    onChange={setYeniSifre}
                    goster={goster}
                    onToggle={() => setGoster((g) => !g)}
                    placeholder="En az 8 karakter"
                  />
                </div>
                <div>
                  <label htmlFor="yeni-sifre-tekrar" className={etiket}>Yeni Şifre (Tekrar)</label>
                  <input
                    id="yeni-sifre-tekrar"
                    name={`yeni_sifre_tekrar_${formKey}`}
                    type={goster ? "text" : "password"}
                    className={girdi}
                    value={yeniSifreTekrar}
                    onChange={(e) => setYeniSifreTekrar(e.target.value)}
                    autoComplete="one-time-code"
                    placeholder="Yeni şifrenizi tekrar girin"
                    maxLength={64}
                  />
                </div>
                <Hata mesaj={hata} />
                <button type="submit" disabled={yuk} className={anaBtn}>
                  {yuk ? "Kaydediliyor..." : "Yeni Şifreyi Kaydet"}
                </button>
                <button type="button" onClick={() => gec("giris")} className={"block w-full text-center text-sm " + linkBtn}>
                  ← Giriş ekranına dön
                </button>
              </form>
            ) : (
              <>
                <form key={`unuttum-mail-${formKey}`} onSubmit={unuttumEpostaDogrula} noValidate autoComplete="off" className="space-y-4">
                  <div>
                    <label htmlFor="auth-unuttum-eposta" className={etiket}>Kayıtlı E-posta Adresiniz</label>
                    <input
                      id="auth-unuttum-eposta"
                      name={`unuttum_eposta_${formKey}`}
                      type="email"
                      className={girdi}
                      value={eposta}
                      onChange={(e) => setEposta(e.target.value)}
                      autoComplete="one-time-code"
                      placeholder="ornek@eposta.com"
                      maxLength={120}
                      autoFocus
                    />
                  </div>
                  <Hata mesaj={hata} />
                  <button type="submit" disabled={yuk} className={anaBtn}>
                    {yuk ? "Kontrol ediliyor..." : "Hesabı Doğrula ve Devam Et"}
                  </button>
                </form>
                <button type="button" onClick={() => gec("giris")} className={"mt-4 block w-full text-center text-sm " + linkBtn}>
                  ← Giriş ekranına dön
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <AuthAlt onBilgi={setBilgi} />

      {bilgi && (
        <BilgiModal baslik={BILGI[bilgi].baslik} onKapat={bilgiKapat}>
          {BILGI[bilgi].icerik}
        </BilgiModal>
      )}
    </div>
  );
}