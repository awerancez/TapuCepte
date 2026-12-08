import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import Apple from "next-auth/providers/apple";
import type { Provider } from "next-auth/providers";
import { randomUUID } from "crypto";
import { authConfig } from "@/auth.config";
import { sifreyleBul, oauthKullanici, demoKullanici } from "@/lib/kullaniciDepo";
import { engelSuresi, olayKaydet, sinirSifirla } from "@/lib/sinirla";
import { otpDogrulandi } from "@/lib/otp";

class KilitHatasi extends CredentialsSignin {
  code = "kilit";
}
class DemoKapaliHatasi extends CredentialsSignin {
  code = "demo_kapali";
}

const ON_DAKIKA = 10 * 60 * 1000;

const saglayicilar: Provider[] = [
  Credentials({
    id: "credentials",
    credentials: { eposta: {}, sifre: {} },
    async authorize(c) {
      const eposta = String(c?.eposta ?? "").trim().toLowerCase();
      const sifre = String(c?.sifre ?? "");
      if (!eposta || !sifre || sifre.length > 200) return null;
      const anahtar = "giris:" + eposta;
      if (engelSuresi(anahtar, 5, ON_DAKIKA) > 0) throw new KilitHatasi();
      const k = await sifreyleBul(eposta, sifre);
      if (!k) {
        olayKaydet(anahtar, ON_DAKIKA);
        return null;
      }
      sinirSifirla(anahtar);
      return { id: k.id, name: k.ad, email: k.eposta };
    },
  }),
  // Demo girişi de 2FA'dan geçer; yalnızca DEMO_HESAP=acik iken çalışır
  Credentials({
    id: "demo",
    name: "Demo",
    credentials: {},
    async authorize() {
      if (process.env.DEMO_HESAP !== "acik") throw new DemoKapaliHatasi();
      const k = await demoKullanici();
      return { id: k.id, name: k.ad, email: k.eposta };
    },
  }),
];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  saglayicilar.push(Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET }));
}
if (process.env.AUTH_APPLE_ID && process.env.AUTH_APPLE_SECRET) {
  saglayicilar.push(Apple({ clientId: process.env.AUTH_APPLE_ID, clientSecret: process.env.AUTH_APPLE_SECRET }));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: saglayicilar,
  callbacks: {
    ...authConfig.callbacks,

    // Google/Apple e-postayı doğrulamamışsa girişi reddet
    async signIn({ account, profile }) {
      const p = profile as Record<string, unknown> | undefined;
      if (account?.provider === "google" || account?.provider === "apple") {
        const dogru = p?.email_verified === true || p?.email_verified === "true";
        return dogru && typeof p?.email === "string" && p.email.length > 0;
      }
      return true;
    },

    async jwt({ token, user, account }) {
      if (account && user) {
        // Birinci aşama geçildi: oturum açılır ama 2FA tamamlanana kadar mfaOk=false
        token.sid = randomUUID();
        token.mfaOk = false;
        token.saglayici = account.provider;
        if (account.provider === "credentials" || account.provider === "demo") {
          token.uid = user.id;
        } else {
          const eposta = (user.email ?? "").toLowerCase();
          const k = await oauthKullanici(eposta, user.name ?? eposta.split("@")[0], account.provider);
          token.uid = k.id;
          token.name = k.ad;
          token.email = k.eposta;
        }
      } else if (token.mfaOk !== true && otpDogrulandi(token.sid, token.uid)) {
        // Karar tamamen sunucudadır: istemcinin gönderdiği hiçbir veri dikkate alınmaz
        token.mfaOk = true;
      }
      return token;
    },
  },
});
