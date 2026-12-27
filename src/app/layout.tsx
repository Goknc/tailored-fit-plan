import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { tr } from "@/i18n/tr";
import { SITE_URL } from "@/lib/site";

// preload: false olanlar sayfanın ilk ekranında görünmez; gerektiğinde iner, açılışı yavaşlatmaz.
// Yerel dosyalar yalnızca Türkçe ve Batı Avrupa harflerini içerir (src/fonts/README.md):
// Google'dan gelen iki parçalı sürümler ilk ekranda fotoğrafla yarışıyordu.
// Gövde ve başlıklar: geometrik sans
const montserrat = localFont({
  variable: "--font-montserrat",
  src: "../fonts/montserrat.woff2",
  weight: "400 700",
});

// Banner başlığı: Montserrat'ın üst üste binen glif konturları içi boş
// harflerde çizgi bırakıyor; Poppins'te bu sorun yok
const poppins = localFont({
  variable: "--font-poppins",
  src: "../fonts/poppins-600.woff2",
  weight: "600",
});

// Dar ve kalın: "Neler sunuyoruz" bölümünün büyük başlığı (tek ağırlık, kontur temiz)
const anton = localFont({
  variable: "--font-anton",
  src: "../fonts/anton.woff2",
  weight: "400",
  preload: false,
});

// Giriş yapılmış alan: modern, okunaklı sans (Vercel'in Geist'i; Türkçe için latin-ext)
const geist = Geist({
  variable: "--font-geist",
  preload: false,
  subsets: ["latin", "latin-ext"],
});

// Logo: el yazısı. Dosyada yalnızca "TailoredFit" yazısının harfleri var
const yellowtail = localFont({
  variable: "--font-yellowtail",
  src: "../fonts/yellowtail-logo.woff2",
  weight: "400",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  preload: false,
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: tr.meta.title, template: `%s | ${tr.meta.title}` },
  description: tr.meta.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${montserrat.variable} ${poppins.variable} ${anton.variable} ${yellowtail.variable} ${geist.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
