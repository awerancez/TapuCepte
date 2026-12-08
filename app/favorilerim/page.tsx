import Header from "@/components/Header";
import FavorilerimIcerik from "@/components/FavorilerimIcerik";

export default function Favorilerim() {
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <Header />
      <section className="mx-auto max-w-6xl p-6">
        <FavorilerimIcerik />
      </section>
    </main>
  );
}
