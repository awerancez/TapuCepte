// Açık yönlendirme (open redirect) saldırısını önler: yalnızca site içi yollara izin verir
export function guvenliDonus(d?: string | null): string {
  if (!d || !d.startsWith("/") || d.startsWith("//") || d.includes("\\")) return "/";
  if (d.startsWith("/api/") || d.startsWith("/giris") || d.startsWith("/dogrulama")) return "/";
  return d;
}
