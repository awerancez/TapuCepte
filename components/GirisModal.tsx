"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import AuthKart from "@/components/AuthKart";

export default function GirisModal({
  mod,
  onKapat,
  onBasari,
}: {
  mod: "giris" | "kayit";
  onKapat: () => void;
  onBasari: () => void;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKapat();
    };
    document.addEventListener("keydown", k);
    const onceki = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = onceki;
    };
  }, [onKapat]);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/60 backdrop-blur-sm"
      onClick={onKapat}
      role="dialog"
      aria-modal="true"
      aria-label="Giriş ve hesap açma"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <AuthKart baslangic={mod} onBasari={onBasari} onKapat={onKapat} />
      </div>
    </div>,
    document.body
  );
}
