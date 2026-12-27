import { Fira_Sans, Fraunces, Instrument_Sans, Space_Grotesk, Space_Mono } from "next/font/google";

// Uygulama (giriş yapılmış alan) yazı tipleri. Türkçe için latin-ext.
// Sade tema (yedekte, bu yüzden önceden yüklenmez): gövde Fira Sans, başlıklar Fraunces
const firaSans = Fira_Sans({ preload: false, variable: "--font-app", weight: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"] });
const fraunces = Fraunces({ preload: false, variable: "--font-app-heading", subsets: ["latin", "latin-ext"] });
// Kobalt teması: başlıklar Space Grotesk, gövde Instrument Sans, sayılar Space Mono
const spaceGrotesk = Space_Grotesk({ variable: "--font-cobalt-display", subsets: ["latin", "latin-ext"] });
const instrumentSans = Instrument_Sans({ variable: "--font-cobalt-body", subsets: ["latin", "latin-ext"] });
const spaceMono = Space_Mono({ variable: "--font-cobalt-mono", weight: ["400", "700"], subsets: ["latin", "latin-ext"] });

export const appFontVariables = [firaSans, fraunces, spaceGrotesk, instrumentSans, spaceMono].map((f) => f.variable).join(" ");
