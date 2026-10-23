"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LMap, TileLayer, GeoJSON as LGeoJSON } from "leaflet";
import { parselGetir } from "@/lib/tkgmIstemci";

type Leaflet = typeof import("leaflet");
type Sorgu = { mahalleId?: string; il: string; ilce: string; mahalle: string; ada: string; parsel: string };
type Props = { geometry?: unknown; mesaj?: string; yukseklik?: string; sorgu?: Sorgu };

const UYDU = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const SOKAK = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export default function ParselHarita({ geometry, mesaj, yukseklik = "h-96", sorgu }: Props) {
  const kap = useRef<HTMLDivElement>(null);
  const kutu = useRef<HTMLDivElement>(null);
  const lRef = useRef<Leaflet | null>(null);
  const harita = useRef<LMap | null>(null);
  const katmanlar = useRef<{ uydu: TileLayer; sokak: TileLayer } | null>(null);
  const parselKatmani = useRef<LGeoJSON | null>(null);
  const [hazir, setHazir] = useState(false);
  const [tur, setTur] = useState<"uydu" | "sokak">("uydu");
  const [tam, setTam] = useState(false);

  // Sunucu parseli getiremediyse tarayıcı kendi internetinden çeker
  const [istemciGeo, setIstemciGeo] = useState<unknown>(null);
  const [bekle, setBekle] = useState(false);
  const [istemciHata, setIstemciHata] = useState("");
  const sorguAnahtar = sorgu ? JSON.stringify(sorgu) : "";

  useEffect(() => {
    if (geometry || !sorguAnahtar) return;
    let iptal = false;
    setBekle(true);
    setIstemciHata("");
    parselGetir(JSON.parse(sorguAnahtar) as Sorgu)
      .then(({ ok, d }) => {
        if (iptal) return;
        if (ok && d.geometry) setIstemciGeo(d.geometry);
        else setIstemciHata(d.hata || "Parsel bulunamadı.");
      })
      .catch(() => {
        if (!iptal) setIstemciHata("Parsel sorgulanamadı.");
      })
      .finally(() => {
        if (!iptal) setBekle(false);
      });
    return () => {
      iptal = true;
    };
  }, [geometry, sorguAnahtar]);

  const gosterilen = geometry ?? istemciGeo;

  // Haritayı kur
  useEffect(() => {
    let iptal = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (iptal || !kutu.current) return;
      lRef.current = L;
      const m = L.map(kutu.current, { zoomControl: false, center: [39, 35], zoom: 6 });
      const uydu = L.tileLayer(UYDU, { attribution: "© Esri", maxZoom: 19 }).addTo(m);
      const sokak = L.tileLayer(SOKAK, { attribution: "© OpenStreetMap", maxZoom: 19 });
      harita.current = m;
      katmanlar.current = { uydu, sokak };
      setHazir(true);
    })();
    return () => {
      iptal = true;
      harita.current?.remove();
      harita.current = null;
      parselKatmani.current = null;
      setHazir(false);
    };
  }, []);

  // Parseli çiz ve oraya odaklan
  useEffect(() => {
    const m = harita.current;
    const L = lRef.current;
    if (!hazir || !m || !L) return;
    parselKatmani.current?.remove();
    parselKatmani.current = null;
    if (!gosterilen) return;
    const k = L.geoJSON(gosterilen as never, {
      style: { color: "#ef4444", weight: 3, fillColor: "#ef4444", fillOpacity: 0.2 },
    }).addTo(m);
    parselKatmani.current = k;
    const b = k.getBounds();
    if (b.isValid()) m.fitBounds(b, { maxZoom: 19, padding: [40, 40] });
  }, [hazir, gosterilen]);

  // Uydu / sokak geçişi
  useEffect(() => {
    const k = katmanlar.current;
    const m = harita.current;
    if (!hazir || !k || !m) return;
    if (tur === "uydu") {
      m.removeLayer(k.sokak);
      k.uydu.addTo(m);
    } else {
      m.removeLayer(k.uydu);
      k.sokak.addTo(m);
    }
  }, [tur, hazir]);

  // Tam ekran
  useEffect(() => {
    const f = () => {
      setTam(document.fullscreenElement === kap.current);
      setTimeout(() => harita.current?.invalidateSize(), 150);
    };
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);

  function tamEkran() {
    if (document.fullscreenElement) document.exitFullscreen();
    else kap.current?.requestFullscreen?.();
  }

  const btn =
    "w-9 h-9 flex items-center justify-center bg-white text-slate-800 font-bold text-lg shadow border border-slate-200 hover:bg-slate-50";

  const bilgiMetni = bekle ? "Parsel aranıyor..." : istemciHata || mesaj || "";

  return (
    <div ref={kap} className={`relative overflow-hidden rounded-xl bg-slate-200 ${yukseklik}`}>
      <div ref={kutu} className="absolute inset-0" />

      <div className="absolute top-3 left-3 z-[1000] flex flex-col rounded-lg overflow-hidden">
        <button type="button" className={btn} onClick={() => harita.current?.zoomIn()} aria-label="Yakınlaştır">+</button>
        <button type="button" className={btn + " border-t-0"} onClick={() => harita.current?.zoomOut()} aria-label="Uzaklaştır">−</button>
      </div>

      <div className="absolute top-3 right-3 z-[1000] flex rounded-lg overflow-hidden shadow border border-slate-200 text-xs font-bold">
        {(["uydu", "sokak"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTur(t)}
            className={"px-3 py-2 " + (tur === t ? "bg-emerald-600 text-white" : "bg-white text-slate-700")}
          >
            {t === "uydu" ? "Uydu" : "Sokak"}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={tamEkran}
        className={btn + " absolute bottom-3 right-3 z-[1000] rounded-lg text-base"}
        aria-label="Tam ekran"
        title={tam ? "Tam ekrandan çık" : "Tam ekran"}
      >
        {tam ? "✕" : "⛶"}
      </button>

      {!gosterilen && bilgiMetni && (
        <div className="absolute inset-0 z-[900] flex items-center justify-center p-6 text-center text-sm text-slate-700 bg-slate-100/85">
          {bilgiMetni}
        </div>
      )}
    </div>
  );
}
