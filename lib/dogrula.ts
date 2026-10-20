export const fotoGecerli = (s: string): boolean => {
  if (/^\/api\/foto\/[a-f0-9]{16}\.(jpg|png|webp)$/.test(s)) return true;
  if (s.length > 500) return false;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};
