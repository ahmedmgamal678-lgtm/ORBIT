import type { Metadata } from "next";
import { Sora, Figtree } from "next/font/google";
import "./globals.css";
import { OrbitMotion } from "@/components/OrbitMotion";

const display = Sora({ subsets: ["latin"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "ORBIT — your knowledge, in motion",
  description: "ORBIT keeps what you know, finds it when you need it, and helps you act on it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${display.variable} ${body.variable}`}>
      <body><OrbitMotion />{children}</body>
    </html>
  );
}
