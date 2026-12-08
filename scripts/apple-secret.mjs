import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { importPKCS8, SignJWT } from "jose";

const { AUTH_APPLE_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY } = process.env;
for (const [ad, d] of Object.entries({ AUTH_APPLE_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY })) {
  if (!d) {
    console.error(`Eksik değişken: ${ad} (.env.local içinde tanımlı olmalı)`);
    process.exit(1);
  }
}

const anahtar = await importPKCS8(APPLE_PRIVATE_KEY.replace(/\\n/g, "\n"), "ES256");
const simdi = Math.floor(Date.now() / 1000);
const gun = 150;
const secret = await new SignJWT({})
  .setProtectedHeader({ alg: "ES256", kid: APPLE_KEY_ID })
  .setIssuer(APPLE_TEAM_ID)
  .setSubject(AUTH_APPLE_ID)
  .setAudience("https://appleid.apple.com")
  .setIssuedAt(simdi)
  .setExpirationTime(simdi + gun * 24 * 3600)
  .sign(anahtar);

const dosya = ".env.local";
const mevcut = existsSync(dosya) ? readFileSync(dosya, "utf-8") : "";
const temiz = mevcut.split("\n").filter((s) => !s.startsWith("AUTH_APPLE_SECRET=")).join("\n").replace(/\n*$/, "\n");
writeFileSync(dosya, temiz + `AUTH_APPLE_SECRET=${secret}\n`);
console.log(`AUTH_APPLE_SECRET yazıldı. ${gun} gün sonra yenilemeniz gerekir (${new Date((simdi + gun * 86400) * 1000).toLocaleDateString("tr-TR")}).`);
