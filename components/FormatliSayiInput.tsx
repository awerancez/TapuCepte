"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
} from "react";
import { bicimle, kanonik, gruplaTam, temizle, imlecKonumu } from "@/lib/sayi";

// Sunucuda uyarı vermemesi için
const useDuzen = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "inputMode" | "defaultValue"> & {
  value: string; // ham metin: "1500000" / "302.45" / ""
  onChange: (raw: string) => void; // ham metin döner; binlik noktası içermez
  ondalik?: number; // izin verilen ondalık hane sayısı (0 = yalnızca tam sayı)
  maxHane?: number; // tam kısımdaki en fazla rakam sayısı
};

export default function FormatliSayiInput({ value, onChange, ondalik = 0, maxHane = 12, onBlur, ...rest }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [metin, setMetin] = useState(() => bicimle(value, ondalik));
  const imlec = useRef<number | null>(null);
  const [, yenile] = useState(0);

  // Dışarıdan gelen değer değişirse (TKGM alanı doldurdu, filtre temizlendi...) görüntüyü eşitle
  useEffect(() => {
    if (kanonik(metin) !== value) setMetin(bicimle(value, ondalik));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // İmleci yeniden konumlandır
  useDuzen(() => {
    if (imlec.current === null) return;
    const k = imlec.current;
    imlec.current = null;
    const el = ref.current;
    if (!el) return;
    if (el.value !== metin) el.value = metin;
    if (document.activeElement === el) el.setSelectionRange(k, k);
  });

  function degisti(e: ChangeEvent<HTMLInputElement>) {
    const v = e.target.value;
    const pos = e.target.selectionStart ?? v.length;
    const tip = (e.nativeEvent as InputEvent).inputType ?? "";
    const onceki = temizle(metin, ondalik, maxHane);
    let sig = temizle(v, ondalik, maxHane);
    let adet = temizle(v.slice(0, pos), ondalik, maxHane).length;

    // Yalnızca bir ayırıcı nokta silindiyse onun yerine yanındaki rakamı sil
    if (sig === onceki) {
      if (tip === "deleteContentBackward" && adet > 0) {
        sig = sig.slice(0, adet - 1) + sig.slice(adet);
        adet -= 1;
      } else if (tip === "deleteContentForward" && adet < sig.length) {
        sig = sig.slice(0, adet) + sig.slice(adet + 1);
      }
      sig = temizle(sig, ondalik, maxHane);
    }

    const [t, o] = sig.split(",");
    const gorunum = gruplaTam(t) + (sig.includes(",") ? "," + (o ?? "") : "");
    imlec.current = imlecKonumu(gorunum, Math.min(adet, sig.length));
    setMetin(gorunum);
    yenile((n) => n + 1); // metin değişmese bile imleç düzeltmesi çalışsın
    const raw = kanonik(gorunum);
    if (raw !== value) onChange(raw);
  }

  function ayril(e: FocusEvent<HTMLInputElement>) {
    const temiz = bicimle(kanonik(metin), ondalik); // sonda kalan "5," -> "5"
    if (temiz !== metin) setMetin(temiz);
    onBlur?.(e);
  }

  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode={ondalik > 0 ? "decimal" : "numeric"}
      autoComplete="off"
      value={metin}
      onChange={degisti}
      onBlur={ayril}
    />
  );
}
