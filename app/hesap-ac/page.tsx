import Header from "@/components/Header";

export default function HesapAc() {
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <Header />
      <section className="max-w-md mx-auto p-6">
        <div className="bg-white border rounded-2xl p-6 text-center">
          <h1 className="text-xl font-extrabold">Hesap Aç</h1>
          <p className="text-sm text-slate-600 mt-2">
            Üyelik sistemi yakında eklenecek. Şimdilik hesap açmadan ücretsiz ilan verebilirsiniz.
          </p>
        </div>
      </section>
    </main>
  );
}
