"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import YeniIlanModal from "@/components/YeniIlanModal";
import GirisModal from "@/components/GirisModal";
import FavoriIkon from "@/components/FavoriIkon";
import { useOturum, cikis } from "@/lib/oturum";
import { useFavoriler } from "@/lib/favoriler";

function FavorilerimLink() {
  const { sayi, hazir } = useFavoriler();
  const rozet = hazir && sayi > 0;
  return (
    <Link
      href="/favorilerim"
      aria-label={rozet ? `Favorilerim, ${sayi} ilan` : "Favorilerim"}
      className="flex items-center gap-2 rounded-lg px-3 py-2 font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
    >
      <FavoriIkon dolu={rozet} className="h-5 w-5 text-rose-400" />
      Favorilerim
      {rozet && (
        <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-[#22c55e] px-1.5 text-[11px] font-bold leading-5 text-slate-950">
          {sayi > 99 ? "99+" : sayi}
        </span>
      )}
    </Link>
  );
}

export default function HeaderSag() {
  const router = useRouter();
  const { kullanici, hazir, bekleyen2fa } = useOturum();
  const [modal, setModal] = useState<null | "giris" | "kayit">(null);
  const kapat = useCallback(() => setModal(null), []);
  // Birinci aşama bitince kullanıcı SMS doğrulama sayfasına gider
  const basari = useCallback(() => {
    setModal(null);
    router.push("/dogrulama");
  }, [router]);

  async function cikisYap() {
    await cikis();
    router.push("/");
    router.refresh();
  }

  const cikisBtn = (
    <button
      type="button"
      onClick={() => void cikisYap()}
      className="rounded-lg px-3 py-2 font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
    >
      Çıkış Yap
    </button>
  );

  return (
    <nav className="ml-auto flex flex-wrap items-center gap-3 text-sm">
      <FavorilerimLink />
      {!hazir ? (
        <div className="h-10 w-44" aria-hidden="true" />
      ) : kullanici ? (
        <>
          <Link
            href="/hesabim"
            className="flex items-center gap-2.5 rounded-full bg-white/5 py-1 pl-1 pr-4 ring-1 ring-white/10 transition hover:bg-white/10"
            title={kullanici.eposta}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#22c55e] text-sm font-bold text-slate-950">
              {kullanici.ad.trim().charAt(0).toLocaleUpperCase("tr")}
            </span>
            <span className="max-w-[10rem] truncate font-semibold text-white">{kullanici.ad}</span>
          </Link>
          {cikisBtn}
          <YeniIlanModal />
        </>
      ) : bekleyen2fa ? (
        <>
          <Link
            href="/dogrulama"
            className="rounded-lg bg-[#16a34a] px-4 py-2.5 font-bold text-white shadow-sm transition hover:bg-[#15803d]"
          >
            SMS doğrulamasını tamamla
          </Link>
          {cikisBtn}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setModal("giris")}
            className="rounded-lg px-4 py-2.5 font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-white/10"
          >
            Giriş Yap
          </button>
          <button
            type="button"
            onClick={() => setModal("kayit")}
            className="rounded-lg bg-[#22c55e] px-4 py-2.5 font-bold text-slate-950 shadow-sm transition hover:bg-[#16a34a]"
          >
            Hesap Aç
          </button>
        </>
      )}
      {modal && <GirisModal mod={modal} onKapat={kapat} onBasari={basari} />}
    </nav>
  );
}
