import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const displaySerif = Fraunces({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal"],
  variable: "--font-display",
  display: "swap",
});

const sans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "r8 — Open-source Wall of Love & testimonial engine",
  description:
    "Self-hosted open-source alternative to Senja and Testimonial.to. Collect customer testimonials, import social proof, and embed fast Walls of Love with one script tag.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#141415" },
  ],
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
      <body className="min-h-[100dvh] bg-[#FAFAFA] text-[#171717] font-sans antialiased selection:bg-[#1D4ED8]/15 selection:text-[#171717]">
        {children}
      </body>
    </html>
  );
}
