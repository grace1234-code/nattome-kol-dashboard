import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_SC } from "next/font/google";
import "./globals.css";

const latin = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-latin",
  display: "swap",
});

const chinese = Noto_Sans_SC({
  weight: ["400", "500", "700"],
  variable: "--font-sc",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Atomic · IG 团购 KOL 追踪",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={`${latin.variable} ${chinese.variable}`}>
      <body>{children}</body>
    </html>
  );
}
