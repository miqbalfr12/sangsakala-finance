import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { ChunkErrorListener } from "@/components/ChunkErrorListener";

export const metadata: Metadata = {
  title: "Sangsakala Finance — Event Financial Management & Control System",
  description: "Platform kontrol, otorisasi, pencatatan transaksi, dan akuntansi keuangan terpadu Sangsakala",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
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
      </body>
    </html>
  );
}
