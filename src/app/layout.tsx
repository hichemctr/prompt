import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ToastProvider } from "@/components/toast";
import { ThemeSync } from "@/components/theme-sync";

export const metadata: Metadata = {
  title: "Atelier de prompts",
  description: "Créez, améliorez et organisez des prompts parfaits pour toutes les IA, avec votre propre clé API.",
  applicationName: "Atelier de prompts",
  appleWebApp: {
    capable: true,
    title: "Atelier",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#07070b",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className="dark">
      <body className="min-h-dvh bg-[#07070b] text-zinc-100 antialiased">
        <ToastProvider>
          <ThemeSync />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
