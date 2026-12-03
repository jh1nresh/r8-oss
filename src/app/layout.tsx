import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const displaySerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "r8 — Open-Source Wall of Love & Testimonial Engine",
  description:
    "Self-hosted open-source alternative to Senja and Testimonial.to. Collect customer testimonials, import social proof, and embed fast Walls of Love with one script tag.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${displaySerif.variable} ${sans.variable} ${mono.variable}`}
    >
      <body className="min-h-screen bg-[#FAF9F6] text-[#141210] font-sans antialiased selection:bg-[#E5482E]/15 selection:text-[#141210]">
        {children}
      </body>
    </html>
  );
}
