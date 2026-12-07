import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Basecamp Outdoor Rent",
  description: "Sistem informasi penyewaan peralatan outdoor dan manajemen ketersediaan stok berbasis cloud.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-stone-50 text-stone-800 antialiased">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-stone-200 py-6 text-center text-xs text-stone-500">
          © {new Date().getFullYear()} Basecamp Outdoor Rent
        </footer>
      </body>
    </html>
  );
}
