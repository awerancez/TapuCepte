"use client";
import { SessionProvider } from "next-auth/react";
import { FavoriGecis } from "@/lib/favoriler";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <FavoriGecis />
      {children}
    </SessionProvider>
  );
}
