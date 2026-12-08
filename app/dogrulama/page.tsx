import { redirect } from "next/navigation";
import { auth } from "@/auth";
import Header from "@/components/Header";
import Dogrulama from "@/components/Dogrulama";
import { kullaniciBul } from "@/lib/kullaniciDepo";
import { telefonMaske } from "@/lib/telefon";
import { guvenliDonus } from "@/lib/yonlendirme";

export default async function DogrulamaSayfa({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const donus = guvenliDonus(Array.isArray(sp.donus) ? sp.donus[0] : sp.donus);
  const o = await auth();
  if (!o?.user?.id) redirect(`/giris?donus=${encodeURIComponent(donus)}`);
  if (o.user.mfaOk) redirect(donus);
  const k = await kullaniciBul(o.user.id);
  if (!k) redirect("/giris");

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <Dogrulama maske={k.telefon ? telefonMaske(k.telefon) : null} donus={donus} />
    </main>
  );
}
