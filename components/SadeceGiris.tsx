"use client";
import type { ReactNode } from "react";
import { useOturum } from "@/lib/oturum";

// İçeriği yalnızca giriş yapmış kullanıcıya gösterir
export default function SadeceGiris({ children }: { children: ReactNode }) {
  const { kullanici } = useOturum();
  return kullanici ? <>{children}</> : null;
}
