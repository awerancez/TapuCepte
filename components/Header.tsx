import Link from "next/link";
import IlanAra from "@/components/IlanAra";
import YeniIlanModal from "@/components/YeniIlanModal";
import { Filtre, BOS_FILTRE } from "@/lib/filtre";

export default function Header({ filtre = BOS_FILTRE }: { filtre?: Filtre }) {
  return (
    <header className="bg-slate-900 text-white border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/" className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white font-extrabold flex items-center justify-center">T</div>
          <div>
            <div className="font-extrabold text-lg leading-tight">
              Tapu<span className="text-emerald-400">Cepte</span>
            </div>
            <div className="text-[10px] font-bold text-slate-400 tracking-wide">ANALİTİK CBS &amp; DEĞERLEME MOTORU</div>
          </div>
        </Link>

        <IlanAra key={JSON.stringify(filtre)} baslangic={filtre} />

        <nav className="flex items-center gap-4 ml-auto text-sm">
          <Link href="/giris" className="font-semibold text-slate-200 hover:text-white">Giriş Yap</Link>
          <Link href="/hesap-ac" className="font-semibold text-slate-200 hover:text-white">Hesap Aç</Link>
          <YeniIlanModal />
        </nav>
      </div>
    </header>
  );
}
