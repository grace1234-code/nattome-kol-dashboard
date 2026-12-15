import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nattome IG 团购 KOL 追踪",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
