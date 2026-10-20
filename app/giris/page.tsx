import Header from "@/components/Header";

export default function Giris() {
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <Header />
      <section className="max-w-md mx-auto p-6">
        <div className="bg-white border rounded-2xl p-6 text-center">
          <h1 className="text-xl font-extrabold">Giriş Yap</h1>
          <p className="text-sm text-slate-600 mt-2">
            Kullanıcı hesapları henüz aktif değil. İlanınızı düzenlemek veya kaldırmak için ilan verirken belirlediğiniz
            yönetim şifresini kullanın.
          </p>
        </div>
      </section>
    </main>
  );
}
