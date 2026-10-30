import type { Metadata } from "next";
import "./globals.css";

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
      </body>
    </html>
  );
}
