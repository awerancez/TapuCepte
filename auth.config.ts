import type { NextAuthConfig, DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string; mfaOk: boolean; sid: string; saglayici: string } & DefaultSession["user"];
  }
}
declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    sid?: string;
    mfaOk?: boolean;
    saglayici?: string;
  }
}

// Node'a özgü hiçbir şey içermez: proxy.ts bunu güvenle kullanır
export const authConfig = {
  providers: [],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/giris", error: "/giris" },
  callbacks: {
    session({ session, token }) {
      session.user.id = token.uid ?? "";
      session.user.mfaOk = token.mfaOk === true;
      session.user.sid = token.sid ?? "";
      session.user.saglayici = token.saglayici ?? "";
      return session;
    },
  },
} satisfies NextAuthConfig;
