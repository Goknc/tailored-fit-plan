import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { tr } from "@/i18n/tr";
import { APP_THEME, DESIGN, THEME_COLOR } from "@/lib/design";
import { SITE_URL } from "@/lib/site";

// preload: false olanlar sayfanın ilk ekranında görünmez, gerektiğinde iner, açılışı yavaşlatmaz.
// Yerel dosyalar yalnızca Türkçe ve Batı Avrupa harflerini içerir (src/fonts/README.md):
// Google'dan gelen iki parçalı sürümler ilk ekranda fotoğrafla yarışıyordu.

// Önce pasif tasarımların yazı tipleri: kullanılmadığı sürece inmez.
// Birine dönülürse onun yazı tiplerindeki "preload: false" satırları silinmeli.
// Rönesans tasarımı: büyük başlıklar Castoro Titling, küçük başlık ve sayılar Alegreya, gövde Alegreya Sans
const renaissanceDisplay = localFont({
  variable: "--font-rn-display",
  src: "../fonts/castoro-titling.woff2",
  weight: "400",
  preload: false,
});
const renaissanceText = localFont({
  variable: "--font-rn-text",
  src: "../fonts/alegreya.woff2",
  weight: "500 800",
  preload: false,
});
const renaissanceBody = localFont({
  variable: "--font-rn-body",
  src: [
    { path: "../fonts/alegreya-sans-400.woff2", weight: "400" },
    { path: "../fonts/alegreya-sans-700.woff2", weight: "700" },
  ],
  preload: false,
});

// Kızıl metal ve krom tasarımı: köşeleri kesik Tektur başlıklarda, Archivo gövdede
const redpillDisplay = localFont({
  variable: "--font-rp-display",
  src: "../fonts/tektur.woff2",
  weight: "500 800",
  preload: false,
});
const superhotBody = localFont({
  variable: "--font-sh-body",
  src: "../fonts/archivo.woff2",
  weight: "400 700",
  preload: false,
});

// SUPERHOT tasarımı: Archivo'nun geniş ve kalın kesimi başlıklarda (gövdesi yukarıdakiyle ortak)
const superhotWide = localFont({
  variable: "--font-sh-wide",
  src: "../fonts/archivo-wide.woff2",
  weight: "800",
  preload: false,
});

// Matrix tasarımı: başlıklar ve sayılar Martian Mono, gövde Geist
const matrixMono = localFont({
  variable: "--font-mx-mono",
  src: "../fonts/martian-mono.woff2",
  weight: "400 700",
  preload: false,
});
const matrixBody = localFont({
  variable: "--font-mx-body",
  src: "../fonts/geist.woff2",
  weight: "400 700",
  preload: false,
});

// Kobalt tasarımı (şu an açık olan). Gövde ve başlıklar: geometrik sans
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

export const viewport: Viewport = { themeColor: THEME_COLOR };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${renaissanceDisplay.variable} ${renaissanceText.variable} ${renaissanceBody.variable} ${redpillDisplay.variable} ${superhotWide.variable} ${superhotBody.variable} ${matrixMono.variable} ${matrixBody.variable} ${montserrat.variable} ${poppins.variable} ${anton.variable} ${yellowtail.variable} ${geist.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className={`${DESIGN === "cobalt" ? "" : APP_THEME} min-h-full flex flex-col`}>
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
