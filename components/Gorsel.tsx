"use client";
import { useState } from "react";

// Görsel yüklenemezse yeşil yer tutucuya düşer
export default function Gorsel({ src, alt, className = "" }: { src?: string | null; alt: string; className?: string }) {
  const [hata, setHata] = useState(false);
  if (!src || hata) {
    return <div className={"bg-gradient-to-br from-emerald-500 to-emerald-800 " + className} role="img" aria-label={alt} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" onError={() => setHata(true)} className={className} />
  );
}
