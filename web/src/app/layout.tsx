import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TxToastStack } from "@/components/TxToastStack";

export const metadata: Metadata = {
  title: "Ciro — Zincir Üstü Cirolu Senet Protokolü | Monad Testnet",
  description:
    "Türk usulü cirolu ticari senetleri teminatlı ciro zinciri, kurumsal iskonto pazarı ve otomatik temerrüt tahsilatıyla Monad Testnet'e taşıyan protokol.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#080A0D] text-[#F4F6F9] antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <TxToastStack />
        </Providers>
      </body>
    </html>
  );
}
