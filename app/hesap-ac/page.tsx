import Header from "@/components/Header";
import AuthSayfa from "@/components/AuthSayfa";
import { guvenliDonus } from "@/lib/yonlendirme";

export default async function HesapAc({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const d = Array.isArray(sp.donus) ? sp.donus[0] : sp.donus;
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <section className="px-4 py-8 sm:py-12">
        <AuthSayfa baslangic="kayit" donus={guvenliDonus(d)} />
      </section>
    </main>
  );
}
