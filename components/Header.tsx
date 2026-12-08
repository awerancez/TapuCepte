"use client";

import Link from "next/link";
import IlanAra from "@/components/IlanAra";
import YeniIlanModal from "@/components/YeniIlanModal";
import FavoriIkon from "@/components/FavoriIkon";
import { Filtre, BOS_FILTRE } from "@/lib/filtre";
import { useOturum, cikis } from "@/lib/oturum";
import { useFavoriler } from "@/lib/favoriler";

function KonumParselIkon() {
  return (
    <svg
      viewBox="0 0 64 72"
      className="h-10 w-10 shrink-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="tapuPinGrad" x1="8" y1="4" x2="56" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="55%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <path
        d="M32 3C16.536 3 4 15.536 4 31c0 17.5 23.2 35.6 26.5 38.1a2.5 2.5 0 0 0 3 0C36.8 66.6 60 48.5 60 31 60 15.536 47.464 3 32 3Z"
        stroke="url(#tapuPinGrad)"
        strokeWidth="3.2"
        fill="#0f172a"
      />
      <circle cx="32" cy="30" r="20" stroke="url(#tapuPinGrad)" strokeWidth="2.2" />
      <circle cx="32" cy="30" r="10.5" stroke="#4ade80" strokeWidth="1.8" />
      <path
        d="M14 24h36M14 36h36M25 12v36M39 12v36M22 21l19 18M41 21L22 39"
        stroke="#22c55e"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      <circle cx="32" cy="52" r="4.5" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2" />
    </svg>
  );
}

export default function Header({ filtre = BOS_FILTRE }: { filtre?: Filtre }) {
  const { kullanici, hazir } = useOturum();
  const { sayi, hazir: favoriHazir } = useFavoriler();
  const rozet = favoriHazir && sayi > 0;

  return (
    <header className="border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <KonumParselIkon />
          <span className="text-2xl font-extrabold tracking-tight leading-none">
            <span className="text-white">TAPU</span>
            <span className="text-[#22c55e]">cepte</span>
          </span>
        </Link>

        <IlanAra key={JSON.stringify(filtre)} baslangic={filtre} />

        <nav className="ml-auto flex flex-wrap items-center gap-4 text-sm">
          <Link
            href="/favorilerim"
            aria-label={rozet ? `Favorilerim, ${sayi} ilan` : "Favorilerim"}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            <FavoriIkon dolu={rozet} className="h-4 w-4 text-rose-400" />
            <span>Favorilerim</span>
            {rozet && (
              <span className="inline-flex min-w-[1.2rem] items-center justify-center rounded-full bg-[#22c55e] px-1.5 text-[11px] font-bold leading-4 text-slate-950">
                {sayi > 99 ? "99+" : sayi}
              </span>
            )}
          </Link>

          {!hazir ? (
            <div className="h-5 w-32 animate-pulse rounded bg-slate-800" />
          ) : kullanici ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-inset ring-emerald-500/30">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {kullanici.ad}
              </span>
              <button
                type="button"
                onClick={cikis}
                className="font-semibold text-slate-300 transition hover:text-white"
              >
                Çıkış Yap
              </button>
              <YeniIlanModal />
            </>
          ) : (
            <>
              <Link href="/giris" className="font-semibold text-slate-200 hover:text-white">
                Giriş Yap
              </Link>
              <Link href="/hesap-ac" className="font-semibold text-slate-200 hover:text-white">
                Hesap Aç
              </Link>
              <YeniIlanModal />
            </>
          )}
        </nav>
      </div>
    </header>
  );
}