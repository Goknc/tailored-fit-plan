import type { Metadata } from "next";
import { Anton, Geist_Mono, Inter_Tight, Montserrat, Poppins, Yellowtail } from "next/font/google";
import "./globals.css";
import { SiteFooter } from "@/components/site-footer";
import { tr } from "@/i18n/tr";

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
  weight: "400",
  subsets: ["latin", "latin-ext"],
});

// Swiss konsepti: Helvetica ruhunda nötr grotesk
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  weight: ["400", "500", "600", "700", "800"],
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
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: tr.meta.title,
  description: tr.meta.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${montserrat.variable} ${poppins.variable} ${anton.variable} ${yellowtail.variable} ${interTight.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
