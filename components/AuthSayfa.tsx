"use client";
import { useRouter } from "next/navigation";
import AuthKart from "@/components/AuthKart";

export default function AuthSayfa({
  baslangic,
  hata,
  donus,
}: {
  baslangic: "giris" | "kayit";
  hata?: string;
  donus?: string;
}) {
  const router = useRouter();
  const hedef = "/dogrulama" + (donus && donus !== "/" ? `?donus=${encodeURIComponent(donus)}` : "");
  return (
    <div>
      {hata && (
        <p
          role="alert"
          className="mx-auto mb-4 max-w-md rounded-xl bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-inset ring-rose-200"
        >
          {hata}
        </p>
      )}
      <AuthKart baslangic={baslangic} onBasari={() => router.push(hedef)} />
    </div>
  );
}
