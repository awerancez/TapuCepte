import { redirect } from "next/navigation";
import { auth } from "@/auth";
import Header from "@/components/Header";
import { kullaniciBul } from "@/lib/kullaniciDepo";
import { telefonMaske } from "@/lib/telefon";

function Bilgi({ ad, deger }: { ad: string; deger: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-100">
      <dt className="text-xs text-slate-500">{ad}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-slate-900">{deger}</dd>
    </div>
  );
}

export default async function Hesabim() {
  const o = await auth();
  if (!o?.user?.id || !o.user.mfaOk) redirect("/dogrulama?donus=%2Fhesabim"); // proxy'ye ek ikinci güvence
  const k = await kullaniciBul(o.user.id);
  if (!k) redirect("/giris");

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <Header />
      <section className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Hesabım</h1>
          <p className="mt-1 text-sm text-slate-500">Bu sayfa yalnızca SMS doğrulamasını tamamlamış kullanıcılara açıktır.</p>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            <Bilgi ad="Ad Soyad" deger={k.ad} />
            <Bilgi ad="E-posta" deger={k.eposta} />
            <Bilgi ad="Telefon" deger={k.telefon ? telefonMaske(k.telefon) : "Kayıtlı değil"} />
            <Bilgi ad="Hesap türü" deger={k.hesapTuru === "kurumsal" ? `Kurumsal${k.firma ? ` (${k.firma})` : ""}` : "Bireysel"} />
            <Bilgi ad="Giriş yöntemleri" deger={k.saglayicilar.join(", ")} />
            <Bilgi ad="İki adımlı doğrulama" deger="Etkin (SMS)" />
          </dl>
        </div>
      </section>
    </main>
  );
}
