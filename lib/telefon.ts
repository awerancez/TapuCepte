// Girilen cep telefonunu 905551234567 biçimine çevirir; geçersizse null
export function telefonNormalize(s: string): string | null {
  let d = s.replace(/\D/g, "");
  if (d.startsWith("0090")) d = d.slice(2);
  if (d.length === 12 && d.startsWith("90")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^5\d{9}$/.test(d) ? "90" + d : null;
}

// 905551234567 -> 0555 123 45 67
export function telefonGoster(e: string): string {
  const d = e.slice(2);
  return `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8, 10)}`;
}

// Sabit (iş) telefonunu 902821234567 biçimine çevirir; geçersizse null
export function sabitTelefonNormalize(s: string): string | null {
  let d = s.replace(/\D/g, "");
  if (d.startsWith("0090")) d = d.slice(2);
  if (d.length === 12 && d.startsWith("90")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[2-4]\d{9}$/.test(d) ? "90" + d : null;
}

// 905551234567 -> +90 555 *** ** 67
export function telefonMaske(e: string): string {
  const d = e.slice(2);
  return `+90 ${d.slice(0, 3)} *** ** ${d.slice(8, 10)}`;
}
