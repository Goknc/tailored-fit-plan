import type { Metadata } from "next";
import { Anton, Archivo_Black, Caveat, DM_Serif_Display, Geist_Mono, Montserrat, Poppins, Special_Elite, Yellowtail } from "next/font/google";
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

// Kolaj konsepti: kesik dergi harfleri, el yazısı notlar, daktilo metni
const archivoBlack = Archivo_Black({ variable: "--font-archivo-black", weight: "400", subsets: ["latin", "latin-ext"] });
const dmSerif = DM_Serif_Display({ variable: "--font-dm-serif", weight: "400", subsets: ["latin", "latin-ext"] });
const caveat = Caveat({ variable: "--font-caveat", weight: ["500", "700"], subsets: ["latin", "latin-ext"] });
const specialElite = Special_Elite({ variable: "--font-special-elite", weight: "400", subsets: ["latin", "latin-ext"] });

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
      className={`${montserrat.variable} ${poppins.variable} ${anton.variable} ${yellowtail.variable} ${archivoBlack.variable} ${dmSerif.variable} ${caveat.variable} ${specialElite.variable} ${geistMono.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
