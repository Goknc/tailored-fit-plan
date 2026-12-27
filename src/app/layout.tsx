import type { Metadata } from "next";
import { Anton, Geist, Geist_Mono, Montserrat, Poppins, Yellowtail } from "next/font/google";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { tr } from "@/i18n/tr";
import { SITE_URL } from "@/lib/site";

// preload: false olanlar sayfanın ilk ekranında görünmez; gerektiğinde iner, açılışı yavaşlatmaz
// Gövde ve başlıklar: geometrik sans (Türkçe karakterler için latin-ext)
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "latin-ext"],
});

// Banner başlığı: Montserrat'ın üst üste binen glif konturları içi boş
// harflerde çizgi bırakıyor; Poppins'te bu sorun yok
const poppins = Poppins({
  variable: "--font-poppins",
  weight: ["600"],
  subsets: ["latin", "latin-ext"],
});

// Dar ve kalın: "Neler sunuyoruz" bölümünün büyük başlığı (tek ağırlık, kontur temiz)
const anton = Anton({
  variable: "--font-anton",
  preload: false,
  weight: "400",
  subsets: ["latin", "latin-ext"],
});

// Giriş yapılmış alan: modern, okunaklı sans (Vercel'in Geist'i; Türkçe için latin-ext)
const geist = Geist({
  variable: "--font-geist",
  preload: false,
  subsets: ["latin", "latin-ext"],
});

// Logo: el yazısı
const yellowtail = Yellowtail({
  variable: "--font-yellowtail",
  weight: "400",
  subsets: ["latin"],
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
