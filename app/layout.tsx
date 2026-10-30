import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { ChunkErrorListener } from "@/components/ChunkErrorListener";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  metadataBase: new URL("https://keuangan.sangsakala.com"),
  title: "Sangsakala Finance — Event Financial Management & Control System",
  description: "Platform kontrol, otorisasi, pencatatan transaksi, dan akuntansi keuangan terpadu Sangsakala",
  icons: {
    icon: "/icons/icon-192x192.png",
    shortcut: "/icons/icon-192x192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Sangsakala Keuangan",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <link rel="icon" href="/icons/icon-192x192.png" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0f172a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Sangsakala Keuangan" />
      </head>
      <body className="bg-slate-950 text-slate-100 min-h-screen antialiased">
        {children}
        <Toaster
          position="top-right"
          theme="dark"
          richColors
          closeButton
          toastOptions={{
            style: {
              background: "#090d16",
              border: "1px solid #1e293b",
              color: "#f8fafc",
            },
          }}
        />
        <ChunkErrorListener />
        <PwaRegister />
      </body>
    </html>
  );
}
