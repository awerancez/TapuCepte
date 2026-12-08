import Header from "@/components/Header";
import AuthSayfa from "@/components/AuthSayfa";
import { guvenliDonus } from "@/lib/yonlendirme";

const HATALAR: Record<string, string> = {
  AccessDenied: "Giriş reddedildi. E-posta adresiniz sağlayıcı tarafından doğrulanmamış olabilir.",
  Configuration: "Kimlik doğrulama yapılandırması eksik (.env.local değerlerini kontrol edin).",
  OAuthAccountNotLinked: "Bu e-posta başka bir yöntemle kayıtlı. O yöntemle giriş yapın.",
};

export default async function Giris({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const tek = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const kod = tek(sp.error);
  const hata = kod ? (HATALAR[kod] ?? "Giriş yapılamadı. Lütfen tekrar deneyin.") : undefined;
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <section className="px-4 py-8 sm:py-12">
        <AuthSayfa baslangic="giris" hata={hata} donus={guvenliDonus(tek(sp.donus))} />
      </section>
    </main>
  );
}
