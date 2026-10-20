// Parselin merkezinden ESRI uydu görüntüsü adresi üretir (fotoğraf yoksa varsayılan görsel)
export function uyduGorselUrl(m?: { lat: number; lon: number } | null): string | null {
  if (!m || !Number.isFinite(m.lat) || !Number.isFinite(m.lon)) return null;
  const hLat = 0.0012;
  const hLon = (hLat * 1.6) / Math.cos((m.lat * Math.PI) / 180);
  const bbox = [m.lon - hLon, m.lat - hLat, m.lon + hLon, m.lat + hLat].map((x) => x.toFixed(6)).join(",");
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${bbox}&bboxSR=4326&imageSR=4326&size=800,500&format=jpg&f=image`;
}
