"use client";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

export default function BilgiModal({
  baslik,
  children,
  onKapat,
}: {
  baslik: string;
  children: ReactNode;
  onKapat: () => void;
}) {
  useEffect(() => {
    // Capture aşamasında yakalanır: Esc yalnızca bu pencereyi kapatır, alttaki giriş penceresini değil
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onKapat();
      }
    };
    window.addEventListener("keydown", k, true);
    const onceki = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k, true);
      document.body.style.overflow = onceki;
    };
  }, [onKapat]);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onKapat}
      role="dialog"
      aria-modal="true"
      aria-label={baslik}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold tracking-tight text-slate-900">{baslik}</h3>
          <button
            type="button"
            onClick={onKapat}
            aria-label="Kapat"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">{children}</div>
        <div className="border-t border-slate-200 px-5 py-3 text-right">
          <button
            type="button"
            onClick={onKapat}
            className="rounded-xl bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
