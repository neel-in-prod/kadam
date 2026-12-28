import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari, Noto_Sans_Gujarati, Noto_Sans_Kannada } from "next/font/google";
import "./globals.css";

const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari", "latin"], variable: "--font-hi" });
const kannada = Noto_Sans_Kannada({ subsets: ["kannada"], variable: "--font-kn" });
const gujarati = Noto_Sans_Gujarati({ subsets: ["gujarati"], variable: "--font-gu" });

export const metadata: Metadata = {
  title: "Kadam",
  description: "Move a little, your way, every week.",
  appleWebApp: { capable: true, title: "Kadam" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFF8EB",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${devanagari.variable} ${kannada.variable} ${gujarati.variable}`}>
      <body>{children}</body>
    </html>
  );
}
