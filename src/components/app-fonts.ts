import { Fira_Sans, Fraunces } from "next/font/google";

// Uygulama (giriş yapılmış alan) yazı tipleri: gövde Fira Sans, başlıklar Fraunces. Türkçe için latin-ext.
const firaSans = Fira_Sans({ variable: "--font-app", weight: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"] });
const fraunces = Fraunces({ variable: "--font-app-heading", subsets: ["latin", "latin-ext"] });

export const appFontVariables = `${firaSans.variable} ${fraunces.variable}`;
