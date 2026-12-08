"use client";
import { useFavoriler } from "@/lib/favoriler";
import FavoriIkon from "@/components/FavoriIkon";

// Kartın içindeki bağlantıya basılmasın diye tıklama durdurulur
export default function FavoriButonu({ ilanId, sinif = "" }: { ilanId: string; sinif?: string }) {
  const { favoriMi, degistir, hazir } = useFavoriler();
  const fav = hazir && favoriMi(ilanId);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        degistir(ilanId);
      }}
      aria-pressed={fav}
      aria-label={fav ? "Favorilerden çıkar" : "Favorilere ekle"}
      title={fav ? "Favorilerden çıkar" : "Favorilere ekle"}
      className={
        "flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-md ring-1 ring-slate-200 transition hover:scale-105 hover:shadow-lg active:scale-90 " +
        (fav ? "text-rose-500" : "text-slate-500 hover:text-rose-500") +
        " " +
        sinif
      }
    >
      <FavoriIkon dolu={fav} />
    </button>
  );
}
