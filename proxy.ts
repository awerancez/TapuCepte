import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

// Göreli Location: Codespaces / ters vekil arkasında yanlış host'a yönlenmeyi önler
const yonlendir = (yol: string) => new NextResponse(null, { status: 307, headers: { Location: yol } });

export const proxy = auth((req) => {
  const o = req.auth;
  const donus = encodeURIComponent(req.nextUrl.pathname + req.nextUrl.search);
  if (!o?.user) return yonlendir(`/giris?donus=${donus}`);
  if (!o.user.mfaOk) return yonlendir(`/dogrulama?donus=${donus}`);
  return NextResponse.next();
});

export const config = { matcher: ["/hesabim/:path*"] };
